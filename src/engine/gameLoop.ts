import clubs from '../data/clubs.json';
import config from '../data/config.json';
import events from '../data/events.json';
import type { Club, EventData, GameState, Player, Position, Role } from './types';

const roleNames:Role[] = ['유망주','백업','로테이션','주전','핵심 선수','슈퍼스타'];
const pick = <T,>(arr:T[]) => arr[Math.floor(Math.random()*arr.length)];
const clamp = (n:number,min:number,max:number) => Math.max(min, Math.min(max,n));
export const clubById = (id:string) => (clubs as Club[]).find(c=>c.id===id)!;
export function stage(age:number) { return age<20?'YOUTH':age<25?'DEVELOPMENT':age<31?'PRIME':age<37?'VETERAN':'RETIREMENT'; }
export function createGame(name:string, position:Position, height:number, weight:number, foot:string, number:number):GameState {
  const base = config.positionDefaults[position];
  const player:Player = { name, position, age:16, height, weight, foot, number, ovr:base, potential:72+Math.floor(Math.random()*19), professionalism:55+Math.floor(Math.random()*25), injuryRisk:10+Math.floor(Math.random()*15), adaptability:50+Math.floor(Math.random()*35), leadership:35+Math.floor(Math.random()*30), pressure:30+Math.floor(Math.random()*35), luck:35+Math.floor(Math.random()*40), clubId:config.startingClubId, role:'유망주', salary:config.baseSalary, marketValue:300000000, goals:0, assists:0, appearances:0, titles:0, caps:0, peakOvr:base, peakValue:300000000, earnings:0, nationalTeam:'U17' };
  const event = pick(events as EventData[]);
  return { player, turn:0, year:config.startingYear, half:'여름', currentEvent:event, offers:[], log:['아직 아무것도 정해지지 않은 16살. 첫 선택이 기다리고 있습니다.'], history:[], ended:false };
}
function applyEffects(p:Player, effects:Record<string,number>) {
  Object.entries(effects).forEach(([key,value]) => {
    if (key==='growth') p.ovr += value;
    else if (key==='role') p.role = roleNames[clamp(roleNames.indexOf(p.role)+value,0,5)];
    else if (key==='salary') p.salary = Math.round(p.salary*(1+value*.25));
    else if (key==='nationalTeam') p.caps += value;
    else if (key in p) (p as unknown as Record<string,number>)[key] += value;
  });
}
export function resolveTurn(game:GameState, choiceIndex:number):GameState {
  const g = structuredClone(game) as GameState, p=g.player, choice=g.currentEvent.choices[choiceIndex];
  const success = !g.currentEvent.probability || Math.random()*100 < g.currentEvent.probability;
  applyEffects(p, success ? choice.effects : (choice.failure ?? { pressure:1 }));
  p.age = 16 + Math.floor((g.turn+1)/2); g.turn += 1; g.year = config.startingYear + Math.floor(g.turn/2); g.half = g.turn%2 ? '겨울' : '여름';
  const growth = Math.max(0, Math.round((p.potential-p.ovr)/10) + (p.professionalism>65?1:0) - (p.age>28?1:0));
  p.ovr = clamp(p.ovr+growth, 1, 99); p.appearances += p.role==='유망주'?2:p.role==='백업'?7:p.role==='로테이션'?14:22; p.goals += p.position==='FW'?Math.floor(Math.random()*4):Math.floor(Math.random()*2); p.assists += Math.floor(Math.random()*3); p.earnings += p.salary; p.marketValue = Math.round(Math.max(10000000, p.ovr*p.ovr*450000)); p.peakOvr=Math.max(p.peakOvr,p.ovr); p.peakValue=Math.max(p.peakValue,p.marketValue);
  if (Math.random()<.07 && p.role!=='유망주') p.titles += 1;
  const current=clubById(p.clubId), interested=(clubs as Club[]).filter(c=>c.id!==p.clubId && c.reputation<=p.ovr+22 && c.reputation>=current.reputation-12 && c.reputation>current.reputation).sort((a,b)=>a.reputation-b.reputation).slice(0, Math.random()<.35?2:1);
  g.offers=interested; g.history.push({year:g.year,half:g.half,club:current.name,ovr:p.ovr,action:`${choice.label} · ${success?'성공':'실패'}`}); g.log.unshift(`${g.year} ${g.half} · ${choice.label} — ${success?'선택이 커리어를 밀어 올렸습니다.':'이번에는 뜻대로 되지 않았습니다.'}`);
  if (p.age>=config.retirementAge || g.turn>=config.totalTurns) { g.ended=true; return g; }
  g.currentEvent=pick(events as EventData[]); return g;
}
export function acceptOffer(game:GameState, clubId:string):GameState { const g=structuredClone(game) as GameState; const target=clubById(clubId); g.player.clubId=target.id; g.player.role='백업'; g.player.salary=Math.round(g.player.salary*(1+Math.max(0,target.reputation-clubById(game.player.clubId).reputation)/100)); g.offers=[]; g.log.unshift(`${target.name}으로 이적했습니다. 제안이 표시되었다면 이적은 확정입니다.`); return g; }
