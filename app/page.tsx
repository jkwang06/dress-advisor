// @ts-nocheck
'use client';

import { useState } from 'react';

export default function Home() {
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleGetRecommendation = async () => {
    if (!city.trim()) {
      setError('请输入城市名称');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city: city.trim() }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || '请求失败');
      }

      const data = await res.json();
      setResult(data);
    } catch (e) {
      setError(e.message || '获取推荐失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ maxWidth: 600, margin: '0 auto', padding: 20 }}>
      <h1>👗 穿衣助手</h1>
      <p>输入城市，获取今日智能穿搭推荐</p>

      <div style={{ marginBottom: 20, display: 'flex', gap: 8 }}>
        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="请输入城市（如：杭州、青岛）"
          style={{ flex: 1, padding: '8px 12px', fontSize: 16 }}
        />
        <button
          onClick={handleGetRecommendation}
          disabled={loading}
          style={{ padding: '8px 20px', fontSize: 16, cursor: 'pointer' }}
        >
          {loading ? '分析中...' : '🎯 获取推荐'}
        </button>
      </div>

      {error && <p style={{ color: 'red' }}>⚠️ {error}</p>}

      {result && (
        <div style={{ background: '#f9f9f9', padding: 16, borderRadius: 8 }}>
          <h2>📍 {result.weather.city} 今日天气</h2>
          <ul>
            <li>天气：{result.weather.weather}</li>
            <li>温度：{result.weather.temperature}℃</li>
            <li>湿度：{result.weather.humidity}%</li>
            <li>风力：{result.weather.wind}</li>
          </ul>

          <h2>✨ 穿搭推荐</h2>
          <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
            {result.recommendation}
          </pre>
        </div>
      )}
    </main>
  );
}