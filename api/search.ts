import ytSearch from 'yt-search';

function extractVideoRenderers(root: any): any[] {
  const found: any[] = [];
  const seenIds = new Set<string>();
  const walk = (node: any) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) walk(node[i]);
      return;
    }
    const vr = node.videoRenderer;
    if (vr && typeof vr.videoId === 'string' && !seenIds.has(vr.videoId)) {
      seenIds.add(vr.videoId);
      const title =
        vr.title?.runs?.map((r: any) => r?.text || '').join('') ||
        vr.title?.simpleText ||
        '';
      const channelTitle =
        vr.ownerText?.runs?.[0]?.text ||
        vr.longBylineText?.runs?.[0]?.text ||
        vr.shortBylineText?.runs?.[0]?.text ||
        'YouTube';
      const thumbArr = vr.thumbnail?.thumbnails;
      const bestThumb = Array.isArray(thumbArr) && thumbArr.length > 0 ? thumbArr[thumbArr.length - 1]?.url : '';
      found.push({
        id: vr.videoId,
        title,
        channelTitle,
        thumbnailUrl: bestThumb || `https://img.youtube.com/vi/${vr.videoId}/hqdefault.jpg`,
        duration: vr.lengthText?.simpleText || '',
        publishedAt: vr.publishedTimeText?.simpleText || '',
        views: vr.viewCountText?.simpleText || '',
        isCurated: false,
      });
    }
    for (const key of Object.keys(node)) {
      if (key !== 'videoRenderer') walk(node[key]);
    }
  };
  walk(root);
  return found;
}

async function searchYouTubeNoHeaderOverflow(query: string): Promise<{ songs: any[]; source: string }> {
  try {
    const ytRes = await fetch('https://www.youtube.com/youtubei/v1/search', {
      method: 'POST',
      signal: AbortSignal.timeout(6500),
      headers: {
        'Content-Type': 'application/json',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
      },
      body: JSON.stringify({
        query,
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20240101.00.00',
            hl: 'id',
            gl: 'ID',
          },
        },
      }),
    });
    if (ytRes.ok) {
      const json: any = await ytRes.json();
      const extracted = extractVideoRenderers(json);
      if (extracted.length > 0) {
        return { songs: extracted, source: 'vercel-youtubei-fetch' };
      }
    }
  } catch {}

  try {
    const pageRes = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=en&gl=US`,
      {
        signal: AbortSignal.timeout(6500),
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      }
    );
    if (pageRes.ok) {
      const html = await pageRes.text();
      const markerMatch = html.match(/(?:var\s+ytInitialData|window\["ytInitialData"\])\s*=\s*(\{[\s\S]*?\});\s*<\/script>/);
      if (markerMatch && markerMatch[1]) {
        const parsed = JSON.parse(markerMatch[1]);
        const extracted = extractVideoRenderers(parsed);
        if (extracted.length > 0) {
          return { songs: extracted, source: 'vercel-yt-initial-data-fetch' };
        }
      }
    }
  } catch {}

  try {
    const r = await ytSearch(query);
    const mapped = (r.videos || []).map((v: any) => ({
      id: v.videoId,
      title: v.title,
      channelTitle: v.author?.name || 'YouTube',
      thumbnailUrl: v.thumbnail || v.image || `https://img.youtube.com/vi/${v.videoId}/hqdefault.jpg`,
      duration: v.timestamp || '',
      publishedAt: v.ago || '',
      views: v.views,
      isCurated: false,
    }));
    if (mapped.length > 0) {
      return { songs: mapped, source: 'vercel-serverless-yt-search' };
    }
  } catch {}

  return { songs: [], source: 'vercel-empty-fallback' };
}

export default async function handler(req: any, res: any) {
  // Set CORS headers for Vercel deployment
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const query = (req.query?.q || '').trim();
    if (!query) {
      return res.status(400).json({ success: false, error: 'Query parameter "q" is required', songs: [] });
    }

    const { songs: rawVideos, source } = await searchYouTubeNoHeaderOverflow(query);
    const lowerQuery = query.toLowerCase();
    const wantsOfficialOnly = /\b(official|mv|klip|vevo)\b/i.test(lowerQuery);
    const scoreEmbedLikelihood = (v: any): number => {
      const title = String(v?.title || '').toLowerCase();
      const ch = String(v?.channelTitle || '').toLowerCase();
      let score = 0;
      if (/\b(karaoke|minus\s*one|no\s*vocal|tanpa\s*vokal|instrumental)\b/i.test(title)) score += 30;
      if (/\b(lirik|lyrics|cover)\b/i.test(title)) score += 12;
      if (/\b(capleo|sing\s*king|karafun|e-motion|gp\s*records|karaoke\s*version)\b/i.test(ch)) score += 20;
      if (!wantsOfficialOnly) {
        if (/\bvevo\b|-\s*topic$/i.test(ch)) score -= 45;
        if (/\b(official\s*music\s*video|official\s*video|official\s*mv|official\s*audio)\b/i.test(title)) score -= 22;
      }
      return score;
    };

    const rankedVideos = [...rawVideos.slice(0, 32)]
      .sort((a, b) => scoreEmbedLikelihood(b) - scoreEmbedLikelihood(a))
      .slice(0, 24);

    return res.status(200).json({
      success: true,
      source,
      query,
      count: rankedVideos.length,
      songs: rankedVideos,
    });
  } catch (err: any) {
    console.error('Vercel search function error:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Gagal mencari video dari YouTube',
      songs: [],
    });
  }
}
