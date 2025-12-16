import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useCallback, useEffect } from "react";
import { 
  AiOutlineRobot, 
  AiOutlineCheckCircle, 
  AiOutlineLoading3Quarters, 
  AiOutlineArrowLeft,
  AiOutlineHistory,
  AiOutlineCloudUpload,
  AiOutlineLineChart
} from "react-icons/ai";
import { trainTotalModel, getModelList, deleteModel } from "@/api/forecastingService";
import type { ModelMetadata } from "@/api/forecastingService";

type TrainingStatus = 'idle' | 'preparing' | 'tuning' | 'training' | 'saving' | 'done' | 'error';

interface TrainingProgress {
  status: TrainingStatus;
  message: string;
  current?: number;
  total?: number;
  metrics?: {
    loss?: number;
    mse?: number;
    valLoss?: number;
    valMse?: number;
  };
  hyperparameters?: {
    lookbackSteps?: number;
    epochs?: number;
    batchSize?: number;
    hiddenUnits?: number[];
    learningRate?: number;
    dropoutRate?: number;
  };
  error?: string;
}

export const Route = createFileRoute("/training")({
  component: TrainingPage,
});

function TrainingPage() {
  const navigate = useNavigate();
  const [training, setTraining] = useState(false);
  const [progress, setProgress] = useState<TrainingProgress>({ 
    status: 'idle',
    message: 'Ready to start training'
  });
  const [epochs, setEpochs] = useState<string>('');
  const [learningRate, setLearningRate] = useState<string>('');
  const [recentModels, setRecentModels] = useState<ModelMetadata[]>([]);
  const [showModels, setShowModels] = useState(false);

  // Load recent models
  useEffect(() => {
    const loadModels = async () => {
      try {
        const models = await getModelList();
        setRecentModels(models);
      } catch (error) {
        console.error("Failed to load models:", error);
      }
    };
    
    loadModels();
  }, []);

  const handleTrain = useCallback(async () => {
    if (epochs.trim() === '' || learningRate.trim() === '') {
      setProgress({
        status: 'error',
        message: 'Training failed',
        error: 'Please enter both Epochs and Learning Rate before training.'
      });
      return;
    }

    try {
      setTraining(true);
      setProgress({
        status: 'preparing',
        message: 'Preparing training data...',
      });

      const epochsNumber = epochs.trim() === '' ? undefined : Number(epochs);
      const learningRateNumber = learningRate.trim() === '' ? undefined : Number(learningRate);

      // Train with hyperparameter tuning
      await trainTotalModel(true, {
        epochs: typeof epochsNumber === 'number' && Number.isFinite(epochsNumber) ? Math.max(1, Math.floor(epochsNumber)) : undefined,
        learningRate: typeof learningRateNumber === 'number' && Number.isFinite(learningRateNumber) ? learningRateNumber : undefined,
      });
      
      // Update recent models after training
      const updatedModels = await getModelList();
      setRecentModels(updatedModels);
      
      setProgress({
        status: 'done',
        message: 'Model trained and saved successfully!',
      });
    } catch (err) {
      console.error("Training failed:", err);
      setProgress({
        status: 'error',
        message: 'Training failed',
        error: err instanceof Error ? err.message : 'An unknown error occurred'
      });
    } finally {
      setTraining(false);
    }
  }, [epochs, learningRate]);

  const handleDeleteModel = async (modelId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this model? This action cannot be undone.')) {
      try {
        await deleteModel(modelId);
        const updatedModels = await getModelList();
        setRecentModels(updatedModels);
      } catch (error) {
        console.error("Failed to delete model:", error);
        alert(`Failed to delete model: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  };

  const getStatusColor = (status: TrainingStatus) => {
    switch (status) {
      case 'done':
        return 'bg-green-100 text-green-800';
      case 'error':
        return 'bg-red-100 text-red-800';
      case 'training':
      case 'tuning':
      case 'saving':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const timeAgo = (date: Date) => {
    const diffMs = Date.now() - date.getTime();
    if (!Number.isFinite(diffMs)) return '';
    if (diffMs < 0) return 'just now';

    const seconds = Math.floor(diffMs / 1000);
    if (seconds < 45) return 'just now';

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;

    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;

    const months = Math.floor(days / 30);
    if (months < 12) return `${months} month${months === 1 ? '' : 's'} ago`;

    const years = Math.floor(months / 12);
    return `${years} year${years === 1 ? '' : 's'} ago`;
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const relative = timeAgo(date);
      return relative || dateString;
    } catch (e) {
      return dateString;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-none mx-auto px-4 py-8">
        <div className="mb-6">
          <div className="inline-flex rounded-md bg-white shadow-sm border border-gray-200 overflow-hidden">
            <Link
              to="/training"
              className="px-4 py-2 text-sm font-medium bg-blue-600 text-white"
            >
              Training
            </Link>
            <Link
              to="/forecasting"
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Forecasting
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate({ to: '/' })}
              className="p-2 rounded-full hover:bg-gray-100"
              aria-label="Go back"
            >
              <AiOutlineArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <h1 className="text-2xl font-bold text-gray-900">Model Training</h1>
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => setShowModels(!showModels)}
              className={`px-4 py-2 rounded-md flex items-center space-x-2 ${
                showModels 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              <AiOutlineHistory className="w-5 h-5" />
              <span>{showModels ? 'Hide Models' : 'View Models'}</span>
            </button>
            <button
              onClick={handleTrain}
              disabled={training}
              className={`px-4 py-2 rounded-md text-white font-medium flex items-center space-x-2 ${
                training ? 'bg-blue-400' : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {training ? (
                <>
                  <AiOutlineLoading3Quarters className="animate-spin w-5 h-5" />
                  <span>Training...</span>
                </>
              ) : (
                <>
                  <AiOutlineRobot className="w-5 h-5" />
                  <span>Train New Model</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-1 gap-6">
          {/* Main content */}
          <div className={`lg:col-span-${showModels ? '2' : '3'}`}>
            <div className={`bg-white rounded-lg shadow overflow-hidden ${showModels ? '' : 'min-h-[650px]'}`}>
              <div className="p-8 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">
                  {showModels ? 'Trained Models' : 'Train a New Model'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {showModels 
                    ? 'View and manage your trained models' 
                    : 'Train a new model with hyperparameter tuning for better predictions'}
                </p>

                {!showModels && (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Epochs</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="e.g. 50"
                        value={epochs}
                        onChange={(e) => setEpochs(e.target.value)}
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        disabled={training}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Learning Rate</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="e.g. 0.005"
                        value={learningRate}
                        onChange={(e) => {
                          setLearningRate(e.target.value);
                        }}
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        disabled={training}
                      />
                    </div>
                  </div>
                )}
              </div>

              {showModels ? (
                <div className="divide-y divide-gray-200">
                  {recentModels.length === 0 ? (
                    <div className="p-6 text-center text-gray-500">
                      No trained models found. Train a new model to get started.
                    </div>
                  ) : (
                    <ul className="divide-y divide-gray-200">
                      {recentModels.map((model) => (
                        <li key={model.id} className="p-4 hover:bg-gray-50">
                          <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center space-x-2">
                                <span className="text-sm font-medium text-blue-600 truncate">
                                  {model.name} v{model.version}
                                </span>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                  {formatDate(model.trainedAt)}
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap gap-2">
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                  {model.hyperparameters.hiddenUnits.join(' → ')} units
                                </span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                                  LR: {model.hyperparameters.learningRate.toExponential(2)}
                                </span>
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                                  Loss: {model.metrics.loss.toExponential(2)}
                                </span>
                              </div>
                            </div>
                            <div className="ml-4 flex-shrink-0 flex space-x-2">
                              <button
                                onClick={() => {
                                  navigate({
                                    to: '/forecasting',
                                  });
                                }}
                                className="p-1.5 rounded-md text-gray-400 hover:text-blue-600 hover:bg-blue-50"
                                title="Use this model"
                              >
                                <AiOutlineLineChart className="w-5 h-5" />
                              </button>
                              <button
                                onClick={(e) => handleDeleteModel(model.id, e)}
                                className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50"
                                title="Delete model"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="p-8">
                  {progress.status === 'idle' && (
                    <div className="text-center py-12">
                      <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-blue-100">
                        <AiOutlineRobot className="h-8 w-8 text-blue-600" />
                      </div>
                      <h3 className="mt-4 text-lg font-medium text-gray-900">Ready to train a new model</h3>
                      <p className="mt-2 text-sm text-gray-500">
                        Click the "Train New Model" button to start the training process with hyperparameter tuning.
                      </p>
                      <div className="mt-6">
                        <button
                          type="button"
                          onClick={handleTrain}
                          className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                          <AiOutlineRobot className="-ml-1 mr-2 h-5 w-5" />
                          Train New Model
                        </button>
                      </div>
                    </div>
                  )}

                  {(progress.status !== 'idle' && progress.status !== 'done' && progress.status !== 'error') && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium text-gray-900">Training in Progress</h3>
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(progress.status)}`}>
                          {progress.status.charAt(0).toUpperCase() + progress.status.slice(1)}
                        </span>
                      </div>
                      
                      <div className="space-y-2">
                        <p className="text-sm text-gray-700">{progress.message}</p>
                        
                        {progress.current !== undefined && progress.total !== undefined && (
                          <div className="mt-4">
                            <div className="flex justify-between text-sm text-gray-600 mb-1">
                              <span>Progress</span>
                              <span>{progress.current} / {progress.total}</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                              <div 
                                className="bg-blue-600 h-2.5 rounded-full" 
                                style={{ 
                                  width: `${Math.round((progress.current / progress.total) * 100)}%`,
                                  transition: 'width 0.3s ease-in-out'
                                }}
                              />
                            </div>
                          </div>
                        )}
                        
                        {(progress.metrics || progress.hyperparameters) && (
                          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                            {progress.metrics && (
                              <div className="bg-gray-50 p-4 rounded-lg">
                                <h4 className="text-sm font-medium text-gray-900 mb-2">Current Metrics</h4>
                                <div className="space-y-1">
                                  {progress.metrics.loss !== undefined && (
                                    <div className="flex justify-between text-sm">
                                      <span className="text-gray-500">Loss:</span>
                                      <span className="font-mono">{progress.metrics.loss.toExponential(4)}</span>
                                    </div>
                                  )}
                                  {progress.metrics.mse !== undefined && (
                                    <div className="flex justify-between text-sm">
                                      <span className="text-gray-500">MSE:</span>
                                      <span className="font-mono">{progress.metrics.mse.toExponential(4)}</span>
                                    </div>
                                  )}
                                  {progress.metrics.valLoss !== undefined && (
                                    <div className="flex justify-between text-sm">
                                      <span className="text-gray-500">Val Loss:</span>
                                      <span className="font-mono">{progress.metrics.valLoss.toExponential(4)}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                            
                            {progress.hyperparameters && (
                              <div className="bg-gray-50 p-4 rounded-lg">
                                <h4 className="text-sm font-medium text-gray-900 mb-2">Hyperparameters</h4>
                                <div className="space-y-1">
                                  {progress.hyperparameters.lookbackSteps !== undefined && (
                                    <div className="flex justify-between text-sm">
                                      <span className="text-gray-500">Lookback Steps:</span>
                                      <span className="font-mono">{progress.hyperparameters.lookbackSteps}</span>
                                    </div>
                                  )}
                                  {progress.hyperparameters.hiddenUnits && (
                                    <div className="flex justify-between text-sm">
                                      <span className="text-gray-500">Architecture:</span>
                                      <span className="font-mono">{progress.hyperparameters.hiddenUnits.join('-')}-1</span>
                                    </div>
                                  )}
                                  {progress.hyperparameters.learningRate !== undefined && (
                                    <div className="flex justify-between text-sm">
                                      <span className="text-gray-500">Learning Rate:</span>
                                      <span className="font-mono">{progress.hyperparameters.learningRate.toExponential(2)}</span>
                                    </div>
                                  )}
                                  {progress.hyperparameters.batchSize !== undefined && (
                                    <div className="flex justify-between text-sm">
                                      <span className="text-gray-500">Batch Size:</span>
                                      <span className="font-mono">{progress.hyperparameters.batchSize}</span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {progress.status === 'done' && (
                    <div className="text-center py-12">
                      <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-green-100">
                        <AiOutlineCheckCircle className="h-8 w-8 text-green-600" />
                      </div>
                      <h3 className="mt-4 text-lg font-medium text-gray-900">Training Complete!</h3>
                      <p className="mt-2 text-sm text-gray-500">
                        Your model has been trained and saved successfully.
                      </p>
                    </div>
                  )}

                  {progress.status === 'error' && (
                    <div className="text-center py-12">
                      <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-red-100">
                        <svg className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                      </div>
                      <h3 className="mt-4 text-lg font-medium text-gray-900">Training Failed</h3>
                      <p className="mt-2 text-sm text-gray-500">
                        {progress.error || 'An unknown error occurred during training.'}
                      </p>
                      <div className="mt-6">
                        <button
                          type="button"
                          onClick={() => {
                            setProgress({ status: 'idle', message: 'Ready to start training' });
                            setTraining(false);
                          }}
                          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                        >
                          <AiOutlineRobot className="-ml-1 mr-2 h-5 w-5" />
                          Try Again
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          {showModels && (
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="p-4 border-b border-gray-200">
                  <h3 className="text-base font-medium text-gray-900">Training Information</h3>
                </div>
                <div className="p-4 space-y-4">
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Model Architecture</h4>
                    <p className="text-sm text-gray-600">
                      Multi-Layer Perceptron (MLP) with automatic architecture optimization
                    </p>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Hyperparameter Tuning</h4>
                    <p className="text-sm text-gray-600 mb-2">
                      The model automatically searches for optimal hyperparameters including:
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600">
                      <li>Number of layers and units</li>
                      <li>Learning rate</li>
                      <li>Dropout rate</li>
                      <li>Batch size</li>
                      <li>Lookback window size</li>
                      <li>Validation split ratio</li>
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Search Space</h4>
                    <div className="space-y-1 text-sm text-gray-600">
                      <div className="flex justify-between">
                        <span>Layers:</span>
                        <span>1-3 hidden layers</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Units:</span>
                        <span>16-128 neurons</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Learning Rate:</span>
                        <span>0.001 - 0.05</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Dropout:</span>
                        <span>0.1 - 0.3</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Lookback:</span>
                        <span>2-5 years</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex items-center text-sm text-gray-500">
                      <AiOutlineCloudUpload className="flex-shrink-0 mr-2 h-5 w-5" />
                      <span>Models are automatically saved to the cloud</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
