export const MAX_LYRIC_CHARS:number;
export function splitLongSegment(segment:{start:number;end:number;text:string}):{start:number;end:number;text:string}[];
export function normalizeSegments(segments:{start:number;end:number;text:string}[]):{start:number;end:number;text:string}[];
export function wordsToLines(words:{word?:string;punctuated_word?:string;start:number;end:number}[],duration:number):{start:number;end:number;text:string}[];
