import * as tf from "@tensorflow/tfjs";

export interface TrainingData {
  years: number[];
  values: number[];
}

export interface TrainedModel {
  model: tf.LayersModel;
  normalizationParams: {
    min: number;
    max: number;
  };
  metrics: {
    loss: number;
    mse: number;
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
}

export interface HyperparameterConfig {
  lookbackSteps?: number[];
  epochs?: number[];
  batchSize?: number[];
  validationSplit?: number[];
  hiddenUnits?: number[][];
  learningRate?: number[];
  dropoutRate?: number[];
}

export interface ModelEvaluation {
  config: {
    lookbackSteps: number;
    epochs: number;
    batchSize: number;
    validationSplit: number;
    hiddenUnits: number[];
    learningRate: number;
    dropoutRate: number;
  };
  normalizationParams?: {
    min: number;
    max: number;
  };
  metrics: {
    loss: number;
    mse: number;
    valLoss?: number;
    valMse?: number;
  };
  model: tf.LayersModel;
}

/**
 * Normalize values to 0-1 range for better model training
 */
export function normalizeData(
  values: number[],
  params?: { min: number; max: number }
): { normalized: number[]; min: number; max: number } {
  const min = params?.min ?? Math.min(...values);
  const max = params?.max ?? Math.max(...values);
  const range = max - min || 1;

  const normalized = values.map((v) => (v - min) / range);
  return { normalized, min, max };
}

/**
 * Denormalize predictions back to original scale
 */
export function denormalizeData(values: number[], min: number, max: number): number[] {
  const range = max - min || 1;
  return values.map((v) => v * range + min);
}

/**
 * Create sequences for time series prediction (lag-based approach)
 */
export function createSequences(
  data: number[],
  lookbackSteps: number = 3
): {
  xs: number[][];
  ys: number[];
} {
  const xs: number[][] = [];
  const ys: number[] = [];

  for (let i = lookbackSteps; i < data.length; i++) {
    xs.push(data.slice(i - lookbackSteps, i));
    ys.push(data[i]);
  }

  return { xs, ys };
}

/**
 * Train an MLP model on emigrant data with specific hyperparameters
 */
export async function trainMLPModel(
  trainingData: TrainingData,
  config?: {
    lookbackSteps?: number;
    epochs?: number;
    batchSize?: number;
    validationSplit?: number;
    hiddenUnits?: number[];
    learningRate?: number;
    dropoutRate?: number;
  }
): Promise<TrainedModel> {
  const {
    lookbackSteps = 3,
    epochs = 100,
    batchSize = 8,
    validationSplit = 0.2,
    hiddenUnits = [32, 16, 8],
    learningRate = 0.01,
    dropoutRate = 0.2,
  } = config || {};

  // Normalize data
  const { normalized, min, max } = normalizeData(trainingData.values);

  // Create sequences
  const { xs, ys } = createSequences(normalized, lookbackSteps);

  if (xs.length === 0) {
    throw new Error("Not enough data to create sequences");
  }

  // Convert to tensors
  const xsTensor = tf.tensor2d(xs);
  const ysTensor = tf.tensor2d(ys, [ys.length, 1]);

  // Build MLP model with configurable architecture
  const layers: tf.layers.Layer[] = [];
  
  // Input layer
  layers.push(
    tf.layers.dense({
      inputShape: [lookbackSteps],
      units: hiddenUnits[0],
      activation: "relu",
    })
  );
  
  layers.push(tf.layers.dropout({ rate: dropoutRate }));

  // Hidden layers
  for (let i = 1; i < hiddenUnits.length; i++) {
    layers.push(
      tf.layers.dense({
        units: hiddenUnits[i],
        activation: "relu",
      })
    );
    if (i < hiddenUnits.length - 1) {
      layers.push(tf.layers.dropout({ rate: dropoutRate * 0.5 }));
    }
  }

  // Output layer
  layers.push(
    tf.layers.dense({
      units: 1,
      activation: "linear",
    })
  );

  const model = tf.sequential({ layers });

  model.compile({
    optimizer: tf.train.adam(learningRate),
    loss: "meanSquaredError",
    metrics: ["mse"],
  });

  // Train the model
  const history = await model.fit(xsTensor, ysTensor, {
    epochs,
    batchSize,
    validationSplit,
    verbose: 0,
  });

  // Get final metrics
  const finalLoss = (history.history.loss as number[]).pop() || 0;
  const finalMSE = (history.history.mse as number[]).pop() || 0;

  // Clean up tensors
  xsTensor.dispose();
  ysTensor.dispose();

  return {
    model,
    normalizationParams: { min, max },
    metrics: {
      loss: finalLoss,
      mse: finalMSE,
    },
    hyperparameters: {
      lookbackSteps,
      epochs,
      batchSize,
      validationSplit,
      hiddenUnits,
      learningRate,
      dropoutRate,
    },
  };
}

/**
 * Perform hyperparameter tuning to find the best model configuration
 */
export async function hyperparameterTuning(
  trainingData: TrainingData,
  config: HyperparameterConfig = {}
): Promise<ModelEvaluation> {
  const {
    lookbackSteps = [2, 3, 4, 5],
    epochs = [50, 100, 150],
    batchSize = [4, 8, 16],
    validationSplit = [0.15, 0.2, 0.25],
    hiddenUnits = [
      [32, 16, 8],
      [64, 32, 16],
      [32, 16],
      [64, 32],
    ],
    learningRate = [0.001, 0.01, 0.05],
    dropoutRate = [0.1, 0.2, 0.3],
  } = config;

  const evaluations: ModelEvaluation[] = [];
  const totalCombinations =
    lookbackSteps.length *
    epochs.length *
    batchSize.length *
    validationSplit.length *
    hiddenUnits.length *
    learningRate.length *
    dropoutRate.length;

  let currentCombination = 0;

  // Generate all combinations and evaluate
  for (const lb of lookbackSteps) {
    for (const ep of epochs) {
      for (const bs of batchSize) {
        for (const vs of validationSplit) {
          for (const hu of hiddenUnits) {
            for (const lr of learningRate) {
              for (const dr of dropoutRate) {
                currentCombination++;
                try {
                  const trainedModel = await trainMLPModel(trainingData, {
                    lookbackSteps: lb,
                    epochs: ep,
                    batchSize: bs,
                    validationSplit: vs,
                    hiddenUnits: hu,
                    learningRate: lr,
                    dropoutRate: dr,
                  });

                  evaluations.push({
                    config: {
                      lookbackSteps: lb,
                      epochs: ep,
                      batchSize: bs,
                      validationSplit: vs,
                      hiddenUnits: hu,
                      learningRate: lr,
                      dropoutRate: dr,
                    },
                    metrics: trainedModel.metrics,
                    model: trainedModel.model,
                  });

                  // Dispose of models that aren't the best (we'll keep the best one)
                  // For now, we'll dispose all and recreate the best at the end
                  trainedModel.model.dispose();
                } catch (error) {
                  console.warn(
                    `Failed to train model with config ${currentCombination}/${totalCombinations}:`,
                    error
                  );
                }
              }
            }
          }
        }
      }
    }
  }

  if (evaluations.length === 0) {
    throw new Error("No models were successfully trained during hyperparameter tuning");
  }

  // Find the best model (lowest validation loss, or lowest loss if no validation)
  evaluations.sort((a, b) => {
    const aLoss = a.metrics.valLoss ?? a.metrics.loss;
    const bLoss = b.metrics.valLoss ?? b.metrics.loss;
    return aLoss - bLoss;
  });

  const bestEvaluation = evaluations[0];

  // Retrain the best model to keep it in memory
  const bestModel = await trainMLPModel(trainingData, bestEvaluation.config);

  return {
    config: bestEvaluation.config,
    normalizationParams: bestModel.normalizationParams,
    metrics: bestModel.metrics,
    model: bestModel.model,
  };
}

/**
 * Make predictions using trained model
 */
export async function makePredictions(
  model: tf.LayersModel,
  lastValues: number[],
  stepsAhead: number,
  normalizationParams: { min: number; max: number }
): Promise<number[]> {
  const predictions: number[] = [];
  let currentSequence = [...lastValues];

  for (let i = 0; i < stepsAhead; i++) {
    const inputTensor = tf.tensor2d([currentSequence]);
    const prediction = model.predict(inputTensor) as tf.Tensor;
    const predValue = (await prediction.data())[0];

    predictions.push(predValue);
    currentSequence = [...currentSequence.slice(1), predValue];

    inputTensor.dispose();
    prediction.dispose();
  }

  // Denormalize predictions
  return denormalizeData(predictions, normalizationParams.min, normalizationParams.max);
}

/**
 * Save trained model and metadata to IndexedDB
 */
export async function saveModelWithMetadata(
  model: tf.LayersModel,
  modelName: string,
  metadata: {
    normalizationParams: { min: number; max: number };
    hyperparameters: TrainedModel["hyperparameters"];
    metrics: TrainedModel["metrics"];
  }
): Promise<void> {
  // Save the model
  await model.save(`indexeddb://${modelName}`);

  // Save metadata to localStorage (IndexedDB doesn't easily support metadata)
  const metadataKey = `${modelName}_metadata`;
  localStorage.setItem(metadataKey, JSON.stringify(metadata));
}

/**
 * Load trained model and metadata from IndexedDB
 */
export async function loadModelWithMetadata(
  modelName: string
): Promise<{
  model: tf.LayersModel;
  metadata: {
    normalizationParams: { min: number; max: number };
    hyperparameters: TrainedModel["hyperparameters"];
    metrics: TrainedModel["metrics"];
  };
} | null> {
  try {
    const model = await tf.loadLayersModel(`indexeddb://${modelName}`);
    const metadataKey = `${modelName}_metadata`;
    const metadataStr = localStorage.getItem(metadataKey);

    if (!metadataStr) {
      console.warn("Model metadata not found, model may not work correctly");
      return null;
    }

    const metadata = JSON.parse(metadataStr);
    return { model, metadata };
  } catch (error) {
    console.error("Failed to load model:", error);
    return null;
  }
}

/**
 * Save trained model to IndexedDB (legacy function for backward compatibility)
 */
export async function saveModel(model: tf.LayersModel, modelName: string): Promise<void> {
  await model.save(`indexeddb://${modelName}`);
}

/**
 * Load trained model from IndexedDB (legacy function for backward compatibility)
 */
export async function loadModel(modelName: string): Promise<tf.LayersModel | null> {
  try {
    const model = await tf.loadLayersModel(`indexeddb://${modelName}`);
    return model;
  } catch (error) {
    console.error("Failed to load model:", error);
    return null;
  }
}
