import { collection, getDocs, query, orderBy, doc, setDoc, getDoc, deleteDoc } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "../firebase";
import * as tf from "@tensorflow/tfjs";
import {
  trainMLPModel,
  makePredictions,
  loadModelWithMetadata as loadLocalModel,
  saveModelWithMetadata as saveLocalModel,
  normalizeData,
  hyperparameterTuning,
} from "../utils/mlpTrainer";
import type { TrainingData, TrainedModel } from "../utils/mlpTrainer";

/* ===================== TYPES ===================== */

export interface ForecastResult {
  historicalYears: number[];
  historicalValues: number[];
  forecastYears: number[];
  forecastValues: number[];
  modelMetrics: {
    loss: number;
    mse: number;
  };
  lookbackSteps: number;
  modelId?: string;
  trainedAt?: string;
}

export interface ModelMetadata {
  id: string;
  name: string;
  version: string;
  metrics: {
    loss: number;
    mse: number;
    valLoss?: number;
    valMse?: number;
  };
  hyperparameters: {
    lookbackSteps: number;
    epochs: number;
    batchSize: number;
    validationSplit: number;
    hiddenUnits: number[];
    learningRate: number;
    dropoutRate: number;
  };
  trainingDataStats: {
    min: number;
    max: number;
    mean: number;
    std: number;
    count: number;
  };
  trainedAt: string;
  createdBy: string;
  description?: string;
  modelPath: string;
  inputShape: number[];
  outputShape: number[];
}

/* ===================== CONSTANTS ===================== */

const MODEL_NAME = "filipino-emigrants-forecast";
const MODEL_COLLECTION = "mlpModels";
const MODEL_STORAGE_PATH = "mlp_models";

// More comprehensive hyperparameter search space
const HYPERPARAM_GRID = {
  lookbackSteps: [3, 4],
  epochs: [50],
  batchSize: [8],
  validationSplit: [0.2],
  hiddenUnits: [
    [32, 16],
    [64, 32],
  ],
  learningRate: [0.005],
  dropoutRate: [0.2],
};

const DEFAULT_CONFIG = {
  lookbackSteps: 3,
  epochs: 100,
  batchSize: 8,
  validationSplit: 0.2,
  hiddenUnits: [32, 16],
  learningRate: 0.01,
  dropoutRate: 0.2,
};

/* ===================== FIREBASE HELPERS ===================== */

async function saveModelToFirebase(
  model: tf.LayersModel,
  metadata: Omit<ModelMetadata, 'id' | 'modelPath'>,
  modelName: string = MODEL_NAME
): Promise<string> {
  // Generate a unique ID for this model version
  const modelId = `${modelName}-${Date.now()}`;
  const modelPath = `${MODEL_STORAGE_PATH}/${modelId}/model.json`;
  
  // Save model to Firebase Storage
  await model.save(tf.io.withSaveHandler(async (artifacts) => {
    // Convert model artifacts to a blob
    const modelJSON = JSON.stringify(artifacts);
    const modelBlob = new Blob([modelJSON], { type: 'application/json' });
    
    // Upload to Firebase Storage
    const storageRef = ref(storage, modelPath);
    await uploadBytes(storageRef, modelBlob);
    
    return {
      modelArtifactsInfo: {
        dateSaved: new Date(),
        modelTopologyType: 'JSON',
      },
    };
  }));

  // Save metadata to Firestore
  const modelDoc = doc(db, MODEL_COLLECTION, modelId);
  await setDoc(modelDoc, {
    ...metadata,
    id: modelId,
    modelPath,
  });

  return modelId;
}

async function loadModelFromFirebase(modelId: string): Promise<{ model: tf.LayersModel, metadata: ModelMetadata }> {
  // Get model metadata from Firestore
  const modelDoc = await getDoc(doc(db, MODEL_COLLECTION, modelId));
  if (!modelDoc.exists()) {
    throw new Error(`Model with ID ${modelId} not found`);
  }
  
  const metadata = modelDoc.data() as ModelMetadata;
  
  // Download model from Firebase Storage
  const modelUrl = await getDownloadURL(ref(storage, metadata.modelPath));
  const model = await tf.loadLayersModel(modelUrl);
  
  return { model, metadata };
}

async function getLatestModelVersion(): Promise<ModelMetadata | null> {
  const q = query(
    collection(db, MODEL_COLLECTION),
    orderBy('trainedAt', 'desc'),
    // where('name', '==', modelName),
    // limit(1)
  );
  
  const querySnapshot = await getDocs(q);
  if (querySnapshot.empty) {
    return null;
  }
  
  return querySnapshot.docs[0].data() as ModelMetadata;
}

/* ===================== DATA FETCH & PREP ===================== */

async function fetchTotalData(): Promise<{
  years: number[];
  values: number[];
}> {
  const q = query(
    collection(db, "emigrantData/sex/years"),
    orderBy("Year", "asc")
  );

  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    throw new Error("No sex emigrant data found.");
  }

  const getSexCount = (d: Record<string, any>, target: 'MALE' | 'FEMALE') => {
    let total = 0;
    for (const [rawKey, rawValue] of Object.entries(d)) {
      if (rawKey === 'Year') continue;
      const value = typeof rawValue === 'number' ? rawValue : Number(rawValue);
      if (!Number.isFinite(value)) continue;

      const key = String(rawKey).trim().toUpperCase();
      if (target === 'FEMALE') {
        if (key === 'FEMALE' || key.startsWith('FEMALE') || key.endsWith('FEMALE')) total += value;
        continue;
      }

      if (key === 'MALE' || key.includes('MALE')) {
        // Note: FEMALE contains MALE, but FEMALE is handled above.
        total += value;
      }
    }
    return total;
  };

  const years: number[] = [];
  const values: number[] = [];

  snapshot.forEach((docSnap) => {
    const d = docSnap.data() as Record<string, any>;
    const year = typeof d.Year === 'number' ? d.Year : Number(d.Year ?? docSnap.id);
    if (!Number.isFinite(year)) return;

    const male = getSexCount(d, 'MALE');
    const female = getSexCount(d, 'FEMALE');
    const total = male + female;
    if (!Number.isFinite(total)) return;

    years.push(year);
    values.push(total);
  });

  if (years.length < 4) {
    throw new Error("At least 4 years of data are required.");
  }

  return { years, values };
}

function calculateDataStats(values: number[]) {
  const sum = values.reduce((a, b) => a + b, 0);
  const mean = sum / values.length;
  const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
  const variance = squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
  const std = Math.sqrt(variance);
  
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    mean,
    std,
    count: values.length,
  };
}

/* ===================== MODEL TRAINING ===================== */

export async function trainTotalModel(
  useHyperparameterTuning: boolean = true,
  options?: {
    epochs?: number;
    learningRate?: number;
  }
): Promise<string> {
  const { values, years } = await fetchTotalData();
  const dataStats = calculateDataStats(values);
  
  // Prepare training data
  const trainingData: TrainingData = { years, values };
  
  let bestModel: TrainedModel;
  
  if (useHyperparameterTuning) {
    // Run hyperparameter tuning
    console.log("Starting hyperparameter tuning...");
    const tuningConfig = {
      ...HYPERPARAM_GRID,
      epochs: [options?.epochs ?? HYPERPARAM_GRID.epochs[0]],
      learningRate: [options?.learningRate ?? HYPERPARAM_GRID.learningRate[0]],
    };
    const tuningResult = await hyperparameterTuning(trainingData, tuningConfig);
    bestModel = {
      model: tuningResult.model,
      normalizationParams: tuningResult.normalizationParams ?? { min: Math.min(...values), max: Math.max(...values) },
      metrics: {
        loss: tuningResult.metrics.loss,
        mse: tuningResult.metrics.mse,
      },
      hyperparameters: {
        lookbackSteps: tuningResult.config.lookbackSteps,
        epochs: tuningResult.config.epochs,
        batchSize: tuningResult.config.batchSize,
        validationSplit: tuningResult.config.validationSplit,
        hiddenUnits: tuningResult.config.hiddenUnits,
        learningRate: tuningResult.config.learningRate,
        dropoutRate: tuningResult.config.dropoutRate,
      },
    };
  } else {
    // Use default configuration
    console.log("Training with default configuration...");
    bestModel = await trainMLPModel(trainingData, {
      ...DEFAULT_CONFIG,
      epochs: options?.epochs ?? DEFAULT_CONFIG.epochs,
      learningRate: options?.learningRate ?? DEFAULT_CONFIG.learningRate,
    });
  }
  
  // Save model metadata
  const modelMetadata: Omit<ModelMetadata, 'id' | 'modelPath'> = {
    name: MODEL_NAME,
    version: `1.0.${Date.now()}`,
    metrics: bestModel.metrics,
    hyperparameters: bestModel.hyperparameters,
    trainingDataStats: dataStats,
    trainedAt: new Date().toISOString(),
    createdBy: 'system',
    description: 'MLP model for forecasting Filipino emigrants',
    inputShape: [bestModel.hyperparameters.lookbackSteps],
    outputShape: [1],
  };

  // Save locally for faster access (Firebase Storage upload disabled)
  await saveLocalModel(bestModel.model, MODEL_NAME, {
    normalizationParams: bestModel.normalizationParams,
    hyperparameters: bestModel.hyperparameters,
    metrics: bestModel.metrics,
  });

  return `local-${modelMetadata.version}`;
}

/* ===================== FORECASTING ===================== */

export async function forecastTotalData(
  yearsAhead: number = 5
): Promise<ForecastResult> {
  const { years, values } = await fetchTotalData();
  
  // Try to load local model first (Firebase saving is optional/disabled)
  let modelData: { model: tf.LayersModel; metadata: any } | null = null;

  try {
    const localModel = await loadLocalModel(MODEL_NAME);
    if (localModel) {
      modelData = {
        model: localModel.model,
        metadata: localModel.metadata,
      };
      console.log("Loaded model from local storage");
    }
  } catch (localError) {
    console.warn("Failed to load local model:", localError);
  }

  // Fall back to Firebase if local is missing
  if (!modelData) {
    try {
      const latestModel = await getLatestModelVersion();
      if (latestModel) {
        modelData = await loadModelFromFirebase(latestModel.id);
        console.log("Loaded model from Firebase");
      }
    } catch (error) {
      console.warn("Failed to load model from Firebase:", error);
    }
  }
  
  if (!modelData) {
    throw new Error("No trained model found. Please train a model first.");
  }
  
  const { model, metadata } = modelData;
  const lookback = metadata.hyperparameters.lookbackSteps;
  
  // Normalize the data
  const { normalized } = normalizeData(values, metadata.normalizationParams);
  
  // Get the last sequence for prediction
  const lastSeq = normalized.slice(-lookback);
  
  // Generate predictions
  const predictions: number[] = await makePredictions(
    model,
    lastSeq,
    yearsAhead,
    metadata.normalizationParams
  );
  
  // Generate forecast years
  const lastYear = years[years.length - 1];
  const forecastYears = Array.from(
    { length: yearsAhead },
    (_, i) => lastYear + i + 1
  );
  
  return {
    historicalYears: years,
    historicalValues: values,
    forecastYears,
    forecastValues: predictions,
    modelMetrics: metadata.metrics,
    lookbackSteps: lookback,
    modelId: metadata.id,
    trainedAt: metadata.trainedAt,
  };
}

/* ===================== MODEL MANAGEMENT ===================== */

export async function getModelList(): Promise<ModelMetadata[]> {
  const q = query(
    collection(db, MODEL_COLLECTION),
    orderBy('trainedAt', 'desc')
  );
  
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(doc => doc.data() as ModelMetadata);
}

export async function getModelById(modelId: string): Promise<ModelMetadata> {
  const docRef = doc(db, MODEL_COLLECTION, modelId);
  const docSnap = await getDoc(docRef);
  
  if (!docSnap.exists()) {
    throw new Error(`Model with ID ${modelId} not found`);
  }
  
  return docSnap.data() as ModelMetadata;
}

export async function deleteModel(modelId: string): Promise<void> {
  // First get the model metadata to delete the storage files
  const model = await getModelById(modelId);
  
  try {
    // Delete the model file from storage
    const storageRef = ref(storage, model.modelPath);
    await deleteObject(storageRef);
    
    // Delete the metadata from Firestore
    await deleteDoc(doc(db, MODEL_COLLECTION, modelId));
  } catch (error) {
    console.error("Error deleting model:", error);
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to delete model: ${message}`);
  }
}
