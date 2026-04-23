'use client';

import { useEffect, useState } from 'react';

interface Entry {
  date: string;
  nickname: string;
  time: string;
}

export default function Leaderboard() {
  const [leaders, setLeaders] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLeaders = async () => {
    try {
      const res = await fetch('/api/sheets');
      const data = await res.json();
      if (Array.isArray(data)) {
        setLeaders(data);
      }
    } catch (error) {
      console.error('Failed to fetch leaders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaders();
  }, []);

  if (loading) return <div className="text-gray-400">Loading Rankings...</div>;

  return (
    <div className="w-full mx-auto mt-2">
      <h3 className="text-2xl font-bold mb-4 text-[var(--text-dark)] text-center drop-shadow-sm">🏆 TOP 3 RANKINGS</h3>
      {leaders.length === 0 ? (
        <p className="text-gray-500 text-center font-bold">랭킹 데이터가 없습니다 😢</p>
      ) : (
        <div className="flex flex-col gap-3">
          {leaders.map((entry, i) => {
            const borderColors = ['border-[#FFD700]', 'border-[#C0C0C0]', 'border-[#CD7F32]'];
            const borderColor = borderColors[i] || 'border-white';
            return (
              <div key={i} className={`flex justify-between items-center py-4 px-6 bg-white rounded-3xl w-full slide-up shadow-md border-4 ${borderColor}`} style={{ animationDelay: `${i * 100}ms` }}>
                <div className="flex items-center gap-3">
                  <span className="text-3xl drop-shadow-md">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : ''}
                  </span>
                  <span className="font-bold text-xl text-[var(--text-dark)] max-w-[120px] truncate">
                    {entry.nickname}
                  </span>
                </div>
                <span className="font-mono text-[var(--cute-skyblue)] text-2xl font-black tracking-wider drop-shadow-sm">
                  {entry.time}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
