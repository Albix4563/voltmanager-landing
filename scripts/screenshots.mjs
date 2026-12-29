import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const captures=['plans','monitor'];
export const captureSize={width:1280,height:720};

// Read the dimensions from the WebP container rather than trusting its filename.
export function webpSize(data) {
  if(data.length<30 || data.toString('ascii',0,4)!=='RIFF' || data.toString('ascii',8,12)!=='WEBP' ||
     data.readUInt32LE(4)!==data.length-8) return null;
  switch(data.toString('ascii',12,16)){
    case 'VP8X': return {width:1+data.readUIntLE(24,3),height:1+data.readUIntLE(27,3)};
    case 'VP8 ':
      if(data.readUIntLE(23,3)!==0x2a019d) return null;
      return {width:data.readUInt16LE(26)&0x3fff,height:data.readUInt16LE(28)&0x3fff};
    case 'VP8L':
      if(data[20]!==0x2f) return null;
      return {width:1+(data.readUInt16LE(21)&0x3fff),height:1+((data.readUIntLE(22,3)>>>6)&0x3fff)};
    default: return null;
  }
}
export async function verifyScreenshots(assets) {
  for(const slot of captures){
    const path=join(assets,'sections',slot+'.webp');
    const size=webpSize(await readFile(path));
    if(!size||size.width!==captureSize.width||size.height!==captureSize.height)
      throw new Error('Invalid real screenshot, expected 1280×720 WebP: '+path);
  }
}
