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
    <div className="w-full max-w-sm mx-auto mt-4">
      <h3 className="text-xl font-bold mb-4 text-gray-300 text-center">🏆 Top 3 Rankings</h3>
      {leaders.length === 0 ? (
        <p className="text-gray-500 text-center">No data yet</p>
      ) : (
        <div className="flex flex-col gap-3">
          {leaders.map((entry, i) => (
            <div key={i} className="flex justify-center items-center py-3 border-b border-white/10 last:border-0 w-full animate-in fade-in duration-300" style={{ animationDelay: `${i * 100}ms` }}>
              <span className="text-2xl mr-2">
                {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : ''}
              </span>
              <span className="font-semibold text-xl text-white mr-3">
                {i + 1}등: {entry.nickname}
              </span>
              <span className="text-gray-500 font-light text-xl mr-3">|</span>
              <span className="font-mono text-blue-400 text-2xl font-black tracking-widest">
                {entry.time}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
