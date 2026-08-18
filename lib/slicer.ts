import { execFile } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { v4 as uuidv4 } from 'uuid';
import { parseSTLBuffer } from './stl-parser';

export interface SlicingOptions {
  stlBuffer: Buffer;
  originalFilename: string;
  infillDensityPercent: number; // 15, 25, 70
  qualityPreset: 'NORMAL' | 'PRECISION';
}

export interface SlicingResult {
  weightGrams: number;
  printTimeSeconds: number;
  boundingBox: {
    max_x: number;
    max_y: number;
    max_z: number;
  };
  usedFallback: boolean;
  rawGcodeHeader?: string;
}

export function parseGcodeHeader(gcodeContent: string): Partial<SlicingResult> {
  const lines = gcodeContent.split('\n').slice(0, 300);

  let weightGrams: number | undefined;
  let printTimeSeconds: number | undefined;
  let maxX: number | undefined;
  let maxY: number | undefined;
  let maxZ: number | undefined;

  for (const line of lines) {
    const trimmed = line.trim();

    if (/total filament weight\s*\[g\]/i.test(trimmed)) {
      const match = trimmed.match(/=\s*([0-9.]+)/);
      if (match) weightGrams = parseFloat(match[1]);
    } else if (/filament used\s*\[g\]/i.test(trimmed)) {
      const match = trimmed.match(/=\s*([0-9.]+)/);
      if (match) weightGrams = parseFloat(match[1]);
    }

    if (/estimated printing time/i.test(trimmed)) {
      const timeMatch = trimmed.match(/=\s*(.+)$/);
      if (timeMatch) {
        const timeStr = timeMatch[1].trim();
        printTimeSeconds = parseGcodeTimeString(timeStr);
      }
    }

    if (/max_x/i.test(trimmed)) {
      const match = trimmed.match(/=\s*([0-9.]+)/);
      if (match) maxX = parseFloat(match[1]);
    }
    if (/max_y/i.test(trimmed)) {
      const match = trimmed.match(/=\s*([0-9.]+)/);
      if (match) maxY = parseFloat(match[1]);
    }
    if (/max_z/i.test(trimmed)) {
      const match = trimmed.match(/=\s*([0-9.]+)/);
      if (match) maxZ = parseFloat(match[1]);
    }
  }

  return {
    weightGrams,
    printTimeSeconds,
    boundingBox:
      maxX !== undefined && maxY !== undefined && maxZ !== undefined
        ? { max_x: maxX, max_y: maxY, max_z: maxZ }
        : undefined,
  };
}

function parseGcodeTimeString(timeStr: string): number {
  if (!isNaN(Number(timeStr))) return Number(timeStr);

  let seconds = 0;
  const hoursMatch = timeStr.match(/(\d+)\s*h/i);
  const minutesMatch = timeStr.match(/(\d+)\s*m/i);
  const secondsMatch = timeStr.match(/(\d+)\s*s/i);

  if (hoursMatch) seconds += parseInt(hoursMatch[1], 10) * 3600;
  if (minutesMatch) seconds += parseInt(minutesMatch[1], 10) * 60;
  if (secondsMatch) seconds += parseInt(secondsMatch[1], 10);

  return seconds > 0 ? seconds : 600;
}

export async function runSecureSlice(options: SlicingOptions): Promise<SlicingResult> {
  const tempDir = os.tmpdir();
  const fileId = uuidv4();
  const inputStlPath = path.join(tempDir, `upload_${fileId}.stl`);
  const outputGcodePath = path.join(tempDir, `slice_${fileId}.gcode`);

  try {
    fs.writeFileSync(inputStlPath, options.stlBuffer);

    const slicerBin = process.env.ORCASLICER_PATH || 'orcaslicer';
    const densityVal = `${options.infillDensityPercent}`;
    const layerHeightVal = options.qualityPreset === 'PRECISION' ? '0.12' : '0.20';
    const speedMultiplierVal = options.qualityPreset === 'PRECISION' ? '0.5' : '1.0';

    // Strict CLI execution args (Array format - NO shell concatenation)
    const execArgs = [
      '--slice',
      '--preset-printer', 'Bambu Lab P1S',
      '--layer-height', layerHeightVal,
      '--print-speed-multiplier', speedMultiplierVal,
      '--sparse-infill-density', densityVal,
      '--outputdir', tempDir,
      inputStlPath
    ];

    let cliResult: { stdout: string; stderr: string } | null = null;

    try {
      cliResult = await new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
        const child = execFile(
          slicerBin,
          execArgs,
          {
            timeout: 15000,
            maxBuffer: 10 * 1024 * 1024,
          },
          (error, stdout, stderr) => {
            if (error) {
              reject(error);
            } else {
              resolve({ stdout, stderr });
            }
          }
        );
      });
    } catch (cliError: any) {
      cliResult = null;
    }

    if (cliResult && fs.existsSync(outputGcodePath)) {
      const gcodeContent = fs.readFileSync(outputGcodePath, 'utf8');
      const parsedGcode = parseGcodeHeader(gcodeContent);
      const fallbackMesh = parseSTLBuffer(options.stlBuffer, options.infillDensityPercent, options.qualityPreset);

      return {
        weightGrams: parsedGcode.weightGrams ?? fallbackMesh.estimatedWeightGrams,
        printTimeSeconds: parsedGcode.printTimeSeconds ?? fallbackMesh.estimatedPrintTimeSeconds,
        boundingBox: parsedGcode.boundingBox ?? {
          max_x: fallbackMesh.boundingBox.max_x,
          max_y: fallbackMesh.boundingBox.max_y,
          max_z: fallbackMesh.boundingBox.max_z,
        },
        usedFallback: false,
        rawGcodeHeader: gcodeContent.slice(0, 1000),
      };
    }

    // Fallback pure JS geometry calculation
    const meshResult = parseSTLBuffer(options.stlBuffer, options.infillDensityPercent, options.qualityPreset);

    return {
      weightGrams: meshResult.estimatedWeightGrams,
      printTimeSeconds: meshResult.estimatedPrintTimeSeconds,
      boundingBox: {
        max_x: meshResult.boundingBox.max_x,
        max_y: meshResult.boundingBox.max_y,
        max_z: meshResult.boundingBox.max_z,
      },
      usedFallback: true,
    };
  } finally {
    if (fs.existsSync(inputStlPath)) {
      try { fs.unlinkSync(inputStlPath); } catch {}
    }
    if (fs.existsSync(outputGcodePath)) {
      try { fs.unlinkSync(outputGcodePath); } catch {}
    }
  }
}
