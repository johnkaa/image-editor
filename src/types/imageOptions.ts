export interface CropOperation {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImageOperations {
  crop: CropOperation;
  brightness: number;
  contrast: number;
  saturation: number;
  grayscale: boolean;
  sepia: boolean;
}

export interface ExportedOperations {
  version: 1;
  source: {
    name: string;
    type: string;
    size: number;
  };
  operations: ImageOperations;
}
