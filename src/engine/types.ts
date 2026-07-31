export type Position = 'FW' | 'MF' | 'DF' | 'GK';
export type Role = '유망주' | '백업' | '로테이션' | '주전' | '핵심 선수' | '슈퍼스타';
export interface Club { id:string; name:string; short:string; country:string; league:string; reputation:number; color:string }
export interface Choice { label:string; description:string; effects:Record<string, number>; failure?:Record<string, number> }
export interface EventData { id:string; title:string; description:string; probability?:number; choices:Choice[] }
export interface Player { name:string; position:Position; age:number; height:number; weight:number; foot:string; number:number; ovr:number; potential:number; professionalism:number; injuryRisk:number; adaptability:number; leadership:number; pressure:number; luck:number; clubId:string; role:Role; salary:number; marketValue:number; goals:number; assists:number; appearances:number; titles:number; caps:number; peakOvr:number; peakValue:number; earnings:number; nationalTeam:string; }
export interface GameState { player:Player; turn:number; year:number; half:'여름'|'겨울'; currentEvent:EventData; offers:Club[]; log:string[]; history:{ year:number; half:string; club:string; ovr:number; action:string }[]; ended:boolean }
