import { z } from 'zod';
export const visualStyles = ['Ghost','Pulse','Cinematic','Glitch','VHS','Dark Matter','Halation','Orbit','Sepia Film','Camcorder','Red Glyphs','Silk Web','Black Portal','Blue Nebula','Gold Shards','Haunted Grid'] as const;
export const lyricStyles = ['Impact','Highlight','Typewriter','Minimal','Ghost','Captions','Cinema','Heat Bloom'] as const;
export const lyricFontGroups = {
  "Brush, marker & handwriting": [
    [
      "CaveatBrush",
      "Caveat Brush"
    ],
    [
      "KaushanScript",
      "Kaushan Script"
    ],
    [
      "Kalam",
      "Kalam Bold"
    ],
    [
      "PermanentMarker",
      "Permanent Marker"
    ],
    [
      "SedgwickAveDisplay",
      "Sedgwick Ave Display"
    ],
    [
      "CoveredByYourGrace",
      "Covered By Your Grace"
    ],
    [
      "RockSalt",
      "Rock Salt"
    ],
    [
      "Yellowtail",
      "Yellowtail"
    ],
    [
      "Sacramento",
      "Sacramento"
    ],
    [
      "Allura",
      "Allura"
    ]
  ],
  "Clean & display": [
    [
      "Anton",
      "Anton"
    ],
    [
      "BebasNeue",
      "Bebas Neue"
    ],
    [
      "Archivo",
      "Archivo"
    ],
    [
      "Sora",
      "Sora"
    ],
    [
      "Jost",
      "Jost"
    ],
    [
      "SpaceMono",
      "Space Mono"
    ],
    ["MomsTypewriter", "Mom's Typewriter"],
    [
      "DMSerifDisplay",
      "DM Serif Display"
    ]
  ]
} as const;
const lyricFonts = Object.values(lyricFontGroups).flat().map(([font])=>font);
export const ratios = ['16:9','9:16','1:1'] as const;
export const lyricSchema = z.object({id:z.string(),start:z.number().min(0),end:z.number().positive(),text:z.string().max(300)}).refine(l=>l.end>l.start,{message:'Each lyric must end after it starts.'});
export const projectSchema = z.object({id:z.string().uuid(),name:z.string().min(1).max(100),duration:z.number().positive().max(600),visual:z.enum(visualStyles),lyricStyle:z.enum(lyricStyles),lyricFont:z.enum(lyricFonts).optional(),lyricColor:z.string().regex(/^#[0-9a-f]{6}$/i).optional(),ratio:z.enum(ratios),exportQuality:z.enum(['1080p','720p']).optional(),loop:z.number().min(5).max(10),lyrics:z.array(lyricSchema).max(500),waveform:z.array(z.number().min(0).max(1)).max(300),audioName:z.string(),updatedAt:z.number()}).superRefine((p,ctx)=>{let last=0; for(const l of [...p.lyrics].sort((a,b)=>a.start-b.start)){if(l.start<last||l.end>p.duration+.02)ctx.addIssue({code:'custom',message:'Lyrics must not overlap or extend beyond the song.'});last=l.end;}});
export type Project = z.infer<typeof projectSchema>;
export type Lyric = z.infer<typeof lyricSchema>;
export type SavedProject = {project:Project;audio:Blob;artwork:Blob|null};
export type RenderJob = {id:string;status:'queued'|'rendering'|'complete'|'error';progress:number;error?:string};
export const freshProject = ():Project=>({id:crypto.randomUUID(),name:'Untitled project',duration:12,visual:'Ghost',lyricStyle:'Ghost',ratio:'16:9',loop:8,lyrics:[],waveform:[],audioName:'',updatedAt:Date.now()});
export function timeLabel(t:number){return `${Math.floor(t/60).toString().padStart(2,'0')}:${Math.floor(t%60).toString().padStart(2,'0')}`}
