import clubs from '../data/clubs.json';
import config from '../data/config.json';
import events from '../data/events.json';
import type { Club, EventData, GameState, Player, Position, Role } from './types';

const roleNames: Role[] = ['유망주', '백업', '로테이션', '주전', '핵심 선수', '슈퍼스타'];
const titles = ['리그 우승', '컵 대회 우승', '올해의 선수', '득점왕', '유럽 대항전 우승'];
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export const clubById = (id: string) => (clubs as Club[]).find((club) => club.id === id) ?? clubs[0] as Club;
export function stage(age: number) { return age < 20 ? 'YOUTH' : age < 25 ? 'DEVELOPMENT' : age < 31 ? 'PRIME' : age < 37 ? 'VETERAN' : 'RETIREMENT'; }

export function createGame(name: string, position: Position, height: number, weight: number, foot: string, number: number): GameState {
  const base = config.positionDefaults[position];
  const player: Player = {
    name, position, age: 16, height, weight, foot, number, ovr: base,
    potential: 72 + Math.floor(Math.random() * 19), professionalism: 55 + Math.floor(Math.random() * 25),
    injuryRisk: 10 + Math.floor(Math.random() * 15), adaptability: 50 + Math.floor(Math.random() * 35),
    leadership: 35 + Math.floor(Math.random() * 30), pressure: 30 + Math.floor(Math.random() * 35), luck: 35 + Math.floor(Math.random() * 40),
    clubId: config.startingClubId, role: '유망주', salary: config.baseSalary, marketValue: 300000000,
    goals: 0, assists: 0, appearances: 0, titles: 0, titleNames: [], caps: 0, nationalGoals: 0, nationalWins: 0,
    nationalBestFinish: '아직 대표팀 기록 없음', peakOvr: base, peakValue: 300000000, earnings: 0, nationalTeam: 'U17'
  };
  return { player, turn: 0, year: config.startingYear, half: '여름', currentEvent: pick(events as EventData[]), log: [], history: [], ended: false };
}

function applyEffects(player: Player, effects: Record<string, number>) {
  Object.entries(effects).forEach(([key, value]) => {
    if (key === 'growth') player.ovr += value;
    else if (key === 'role') player.role = roleNames[clamp(roleNames.indexOf(player.role) + value, 0, roleNames.length - 1)];
    else if (key === 'salary') player.salary = Math.round(player.salary * (1 + value * 0.25));
    else if (key === 'nationalTeam') player.caps += value;
    else if (key in player && typeof (player as unknown as Record<string, unknown>)[key] === 'number') (player as unknown as Record<string, number>)[key] += value;
  });
}

function addTransferChoices(event: EventData, player: Player): EventData {
  const current = clubById(player.clubId);
  const interested = (clubs as Club[])
    .filter((club) => club.id !== current.id && club.reputation > current.reputation && club.reputation <= player.ovr + 10 && club.reputation - current.reputation <= 14)
    .sort((a, b) => a.reputation - b.reputation).slice(0, 2);
  if (!interested.length) return event;
  return {
    ...event,
    choices: [...event.choices, ...interested.map((club) => ({
      label: `${club.name}으로 이적한다`, description: `${club.league} · OVR ${club.reputation} · 현재 OVR ${player.ovr}에서 도전 가능한 단계`, effects: { adaptability: 2 }, transferClubId: club.id
    }))]
  };
}

export function resolveTurn(game: GameState, choiceIndex: number): GameState {
  const g = structuredClone(game) as GameState;
  const p = g.player;
  const event = g.currentEvent;
  const choice = event.choices[choiceIndex];
  const success = !event.probability || Math.random() * 100 < event.probability;
  applyEffects(p, success ? choice.effects : (choice.failure ?? { pressure: 1 }));
  const previousClub = clubById(p.clubId);
  if (choice.transferClubId) {
    const target = clubById(choice.transferClubId);
    p.clubId = target.id;
    p.role = '백업';
    p.salary = Math.round(p.salary * (1 + Math.max(0, target.reputation - previousClub.reputation) / 100));
  }
  g.turn += 1;
  // 한 나이는 두 턴을 사용한다. 화면에서는 두 턴을 나이별로 합산한다.
  const careerYear = Math.floor((g.turn - 1) / 2);
  p.age = 16 + careerYear;
  g.year = config.startingYear + careerYear;
  g.half = g.turn % 2 ? '겨울' : '여름';
  const growth = Math.max(0, Math.round((p.potential - p.ovr) / 10) + (p.professionalism > 65 ? 1 : 0) - (p.age > 28 ? 1 : 0));
  p.ovr = clamp(p.ovr + growth, 1, 99);
  const appearances = p.role === '유망주' ? 2 : p.role === '백업' ? 7 : p.role === '로테이션' ? 14 : 22;
  p.appearances += appearances;
  p.goals += p.position === 'FW' ? Math.floor(Math.random() * 4) : Math.floor(Math.random() * 2);
  p.assists += Math.floor(Math.random() * 3);
  p.earnings += p.salary;
  p.marketValue = Math.round(Math.max(10000000, p.ovr * p.ovr * 450000));
  p.peakOvr = Math.max(p.peakOvr, p.ovr); p.peakValue = Math.max(p.peakValue, p.marketValue);
  if (choice.effects.nationalTeam && success) {
    p.nationalWins += 1;
    p.nationalGoals += p.position === 'FW' ? Math.floor(Math.random() * 2) : 0;
    p.nationalBestFinish = p.caps >= 10 ? '월드컵 4강' : p.caps >= 5 ? '아시안컵 준우승' : '연령별 대표팀 본선';
  }
  if (Math.random() < 0.07 && p.role !== '유망주') { p.titles += 1; p.titleNames.push(p.age < 24 ? '영플레이어상' : pick(titles)); }
  const current = clubById(p.clubId);
  const rating = clamp(Math.round(6.4 + (p.ovr - 60) / 30 + Math.random() * 1.2), 5, 9.9);
  g.history.push({ year: g.year, half: g.half, age: p.age, club: current.name, clubId: current.id, ovr: p.ovr, appearances, goals: p.goals, assists: p.assists, rating, action: `${choice.label} · ${success ? '성공' : '실패'}` });
  g.log.unshift(`${g.year} ${g.half} · ${choice.label}${choice.transferClubId ? ` · ${current.name} 합류` : ''}`);
  const latest = g.history[g.history.length - 1];
  const beforeLatest = g.history[g.history.length - 2];
  if (latest && beforeLatest && latest.age === beforeLatest.age) {
    latest.appearances += beforeLatest.appearances;
    latest.rating = Number(((latest.rating + beforeLatest.rating) / 2).toFixed(1));
    g.history.splice(g.history.length - 2, 1);
  }
  if (latest) {
    const recordedGoals = g.history.filter((entry) => entry !== latest).reduce((sum, entry) => sum + entry.goals, 0);
    const recordedAssists = g.history.filter((entry) => entry !== latest).reduce((sum, entry) => sum + entry.assists, 0);
    latest.goals = Math.max(0, p.goals - recordedGoals);
    latest.assists = Math.max(0, p.assists - recordedAssists);
  }
  if (p.age >= config.retirementAge || g.turn >= config.totalTurns) { g.ended = true; return g; }
  g.currentEvent = addTransferChoices(pick(events as EventData[]), p);
  return g;
}
