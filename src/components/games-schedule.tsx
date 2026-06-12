"use client";

import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, CloudSun, RefreshCw } from "lucide-react";
import { getKoreanGameStatus, getKoreanStadiumName, hasGameScore } from "@/lib/game-ui";

type Team = {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  color: string;
  emblemUrl: string | null;
};

export type ScheduleWeather = {
  chip: string;
  condition: string;
  temperature: number | null;
  rainProbability: number | null;
  isIndoor: boolean;
} | null;

export type ScheduleGame = {
  id: string;
  startsAt: string;
  status: string;
  stadium: string;
  homeScore: number | null;
  awayScore: number | null;
  homeTeam: Team;
  awayTeam: Team;
  weather?: ScheduleWeather;
  _count?: {
    posts: number;
  };
};

type GamesResponse = {
  games: ScheduleGame[];
};

function addDays(dateText: string, amount: number) {
  const date = new Date(`${dateText}T12:00:00+09:00`);
  date.setDate(date.getDate() + amount);
  return date.toISOString().slice(0, 10);
}

function formatGameTime(value: string) {
  const date = new Date(value);
  const kstTime = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const hours = String(kstTime.getUTCHours()).padStart(2, "0");
  const minutes = String(kstTime.getUTCMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

function syncUrl(dateText: string) {
  const nextUrl = `/games?date=${dateText}`;
  if (window.location.pathname + window.location.search !== nextUrl) {
    window.history.pushState(null, "", nextUrl);
  }
}

export function GamesSchedule({
  initialDate,
  initialGames
}: {
  initialDate: string;
  initialGames: ScheduleGame[];
}) {
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [games, setGames] = useState(initialGames);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadGames = useCallback(async (dateText: string, showLoading = false) => {
    if (showLoading) setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/games?date=${dateText}`, { cache: "no-store" });
      if (!response.ok) throw new Error("경기 데이터를 불러오지 못했습니다.");

      const data = (await response.json()) as GamesResponse;
      setGames(data.games);
      setLastUpdatedAt(new Date());
    } catch {
      setError("경기 정보를 새로고침하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  const changeDate = useCallback(
    (nextDate: string) => {
      if (!nextDate || nextDate === selectedDate) return;
      setSelectedDate(nextDate);
      syncUrl(nextDate);
      void loadGames(nextDate, true);
    },
    [loadGames, selectedDate]
  );

  const handleDateInput = useCallback(
    (event: FormEvent<HTMLInputElement>) => {
      changeDate(event.currentTarget.value);
    },
    [changeDate]
  );

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      void loadGames(selectedDate);
    }, 45000);

    return () => window.clearInterval(intervalId);
  }, [loadGames, selectedDate]);

  const updatedLabel = useMemo(() => {
    if (!lastUpdatedAt) return "초기 데이터";
    return `${new Intl.DateTimeFormat("ko-KR", {
      hour: "2-digit",
      minute: "2-digit"
    }).format(lastUpdatedAt)} 업데이트`;
  }, [lastUpdatedAt]);

  return (
    <section className="section game-schedule-panel">
      <div className="game-schedule-header">
        <h1 className="section-title">경기 일정</h1>
        <div className="date-switcher" aria-label="경기 날짜 선택">
          <button
            className="icon-button"
            type="button"
            onClick={() => changeDate(addDays(selectedDate, -1))}
            aria-label="이전 날짜"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <strong>{selectedDate}</strong>
          <button
            className="icon-button"
            type="button"
            onClick={() => changeDate(addDays(selectedDate, 1))}
            aria-label="다음 날짜"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
        <label className="date-picker">
          <CalendarDays size={16} aria-hidden="true" />
          <input type="date" value={selectedDate} onInput={handleDateInput} onChange={handleDateInput} />
        </label>
      </div>

      <div className="game-refresh-meta">
        <span className={isLoading ? "refreshing" : ""}>
          <RefreshCw size={14} aria-hidden="true" />
          {isLoading ? "업데이트 중" : updatedLabel}
        </span>
        {error ? <b>{error}</b> : null}
      </div>

      <div className="game-list">
        {games.length ? (
          games.map((game) => {
            const hasScore = hasGameScore(game.awayScore, game.homeScore);
            const statusLabel = getKoreanGameStatus(game.status);

            return (
              <Link className={`schedule-game-row ${game.status.toLowerCase()}`} href={`/games/${game.id}`} key={game.id}>
                <div className="schedule-team home">
                  <span>홈</span>
                  <strong>{game.homeTeam.name}</strong>
                </div>
                <div className="schedule-scoreboard">
                  {hasScore ? (
                    <strong>
                      {game.homeScore} - {game.awayScore}
                    </strong>
                  ) : (
                    <strong>{formatGameTime(game.startsAt)}</strong>
                  )}
                  <span>vs</span>
                </div>
                <div className="schedule-team away">
                  <span>원정</span>
                  <strong>{game.awayTeam.name}</strong>
                </div>
                <div className="schedule-game-meta">
                  <strong>{getKoreanStadiumName(game.stadium)}</strong>
                  <span>
                    {game.weather ? (
                      <>
                        <CloudSun size={13} aria-hidden="true" /> {game.weather.chip}
                      </>
                    ) : "날씨 준비 중"}
                  </span>
                  <span>
                    {statusLabel ? `${statusLabel} · ` : ""}
                    {game._count?.posts ?? 0}개 반응
                  </span>
                </div>
              </Link>
            );
          })
        ) : (
          <div className="empty">등록된 경기가 없습니다. 외부 데이터가 실패하면 마지막 캐시 데이터가 표시됩니다.</div>
        )}
      </div>
    </section>
  );
}
