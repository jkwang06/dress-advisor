// app/api/recommend/route.js
export const runtime = 'edge';

export async function POST(request) {
  try {
    const body = await request.json();
    const { city } = body;

    if (!city) {
      return Response.json({ error: '请输入城市名称' }, { status: 400 });
    }

    console.log('收到推荐请求，城市：', city);

    // 1. 获取天气
    const weatherData = await getWeather(city);
    if (!weatherData) {
      console.error('天气数据获取失败');
      return Response.json({ error: '天气数据获取失败' }, { status: 500 });
    }

    console.log('天气数据获取成功：', weatherData);

    // 2. AI 推荐
    const outfitRecommendation = await getAIRecommendation(weatherData);
    if (!outfitRecommendation) {
      console.error('AI 推荐生成失败');
      return Response.json({ error: 'AI推荐生成失败' }, { status: 500 });
    }

    console.log('AI 推荐生成成功');

    return Response.json({
      weather: weatherData,
      recommendation: outfitRecommendation,
    });
  } catch (error) {
    console.error('推荐接口未知异常：', error);
    return Response.json({ error: '服务器内部错误' }, { status: 500 });
  }
}

// ---------- 天气 API 调用 ----------
async function getWeather(cityName) {
  const url = 'https://kzqtqyb.market.alicloudapi.com/api/weather/real/time';

  console.log('===== 天气 API 调试信息 =====');
  console.log('请求 URL:', url);
  console.log('城市:', cityName);

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `APPCODE ${process.env.WEATHER_APPCODE}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ city: cityName }).toString(),
  });

  console.log('响应状态码:', res.status);
  const text = await res.text();
  console.log('响应内容:', text);

  if (!res.ok) {
    console.error('天气 API 请求失败，状态码：', res.status);
    return null;
  }

  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    console.error('天气 API 返回非 JSON:', text);
    return null;
  }

  // 真实数据结构：json.data.data 里才是天气详情
  const today = json?.data?.data;
  if (!today) {
    console.error('天气数据结构异常，未找到 data.data');
    return null;
  }

  // 解析我们需要的字段
  const weather = {
    city: today.city || cityName,
    weather: today.wea || '未知',
    temperature: today.tem || '未知',
    humidity: today.humidity || '未知',
    wind: `${today.win || ''} ${today.win_speed || ''}`.trim() || '未知',
    // 可选：也可以加上空气质量和紫外线，传给 AI 时更丰富
    air: today.air || '',
    air_level: today.air_level || '',
    uvIndex: today.uvIndex || '',
    air_tips: today.air_tips || '',
  };

  console.log('解析后的天气数据:', weather);
  return weather;
}

// ---------- 百炼大模型调用 ----------
async function getAIRecommendation(weather) {
  const prompt = `
你是一名专业形象顾问。请根据以下今天的天气信息，给出一套实用的穿搭推荐。
【天气信息】
城市：${weather.city}
天气：${weather.weather}
温度：${weather.temperature}℃
湿度：${weather.humidity}
风力：${weather.wind}
空气质量：${weather.air_level} (${weather.air_tips || ''})
紫外线指数：${weather.uvIndex}

请直接给出穿搭建议，包含：
1. 总体搭配名称（如“清爽通勤装”）
2. 具体单品推荐（上装、下装、鞋子等）
3. 搭配理由
4. 小贴士（如是否需要带伞、是否需要注意防晒等）

用简洁的中文回答，不要输出JSON，直接说人话。
  `.trim();

  console.log('===== 调用百炼大模型 =====');

  const res = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.BAILIAN_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'qwen-plus',
      messages: [
        { role: 'system', content: '你是资深穿搭顾问。' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
    }),
  });

  console.log('百炼响应状态码:', res.status);

  if (!res.ok) {
    const errorText = await res.text();
    console.error('百炼请求失败，错误信息:', errorText);
    return null;
  }

  const data = await res.json();
  console.log('百炼返回内容:', data.choices[0].message.content.slice(0, 100) + '...');
  return data.choices[0].message.content;
}