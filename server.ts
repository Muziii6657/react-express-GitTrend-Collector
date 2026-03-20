import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import fs from 'fs';
import axios from 'axios';
import * as cheerio from 'cheerio';
import cors from 'cors';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'trending.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // API: Get current trending data
  app.get('/api/trending', (req, res) => {
    console.log('GET /api/trending');
    try {
      if (fs.existsSync(DATA_FILE)) {
        const dataStr = fs.readFileSync(DATA_FILE, 'utf-8');
        if (!dataStr) {
          return res.json([]);
        }
        const data = JSON.parse(dataStr);
        res.json(data);
      } else {
        res.json([]);
      }
    } catch (err) {
      console.error('Error reading trending data:', err);
      res.status(500).json({ error: 'Failed to read data' });
    }
  });

  // API: Trigger scrape
  app.post('/api/scrape', async (req, res) => {
    console.log('POST /api/scrape - Starting scrape...');
    try {
      // 1. Scrape GitHub Trending page using axios + cheerio (faster and more stable)
      // Added robust retry logic and longer timeout
      let response;
      let maxRetries = 5; // Increased to 5 retries
      let attempt = 0;
      
      while (attempt < maxRetries) {
        try {
          attempt++;
          console.log(`Scrape attempt ${attempt}/${maxRetries}...`);
          response = await axios.get('https://github.com/trending', {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9,zh-CN;q=0.8,zh;q=0.7',
              'Cache-Control': 'no-cache',
              'Pragma': 'no-cache'
            },
            timeout: 30000 // Increased to 30 seconds timeout
          });
          break; // Success!
        } catch (err: any) {
          console.error(`Attempt ${attempt} failed: ${err.message}`);
          if (attempt >= maxRetries) throw err;
          // Wait before retrying (exponential backoff: 3s, 6s, 9s...)
          const delay = attempt * 3000;
          console.log(`Waiting ${delay}ms before next attempt...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }

      if (!response) throw new Error('Failed to get response from GitHub');
      
      const $ = cheerio.load(response.data);
      const trendingRepos: any[] = [];

      $('article.Box-row').each((i, row) => {
        const $row = $(row);
        const titleLink = $row.find('h2 a');
        const repoPath = titleLink.attr('href')?.substring(1) || '';
        const description = $row.find('p').text().trim() || '';
        const language = $row.find('[itemprop="programmingLanguage"]').text().trim() || 'Unknown';
        
        // Stars and forks are in <a> tags with specific icons
        const starsText = $row.find('a[href$="/stargazers"]').text().trim().replace(/,/g, '') || '0';
        const forksText = $row.find('a[href$="/forks"]').text().trim().replace(/,/g, '') || '0';
        
        trendingRepos.push({
          repoPath,
          name: repoPath.split('/')[1] || '',
          author: repoPath.split('/')[0] || '',
          description,
          language,
          stars: parseInt(starsText) || 0,
          forks: parseInt(forksText) || 0,
          url: `https://github.com/${repoPath}`
        });
      });

      console.log(`Scraped ${trendingRepos.length} repos from HTML.`);

      // 2. Enrich with GitHub API
      const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
      const enrichedRepos = [];

      // Limit to top 15 to avoid timeouts and rate limits
      const reposToEnrich = trendingRepos.slice(0, 15);

      for (const repo of reposToEnrich) {
        try {
          const headers: any = {
            'User-Agent': 'GitHub-Trending-Collector'
          };
          if (GITHUB_TOKEN) {
            headers['Authorization'] = `token ${GITHUB_TOKEN}`;
          }
          
          const apiResponse = await axios.get(`https://api.github.com/repos/${repo.repoPath}`, { 
            headers,
            timeout: 5000 
          });
          const repoData = apiResponse.data;

          enrichedRepos.push({
            ...repo,
            stars: repoData.stargazers_count,
            forks: repoData.forks_count,
            watchers: repoData.watchers_count,
            open_issues: repoData.open_issues_count,
            last_update: repoData.updated_at,
            created_at: repoData.created_at,
            license: repoData.license?.name || 'None'
          });
        } catch (apiError: any) {
          console.error(`Error fetching API for ${repo.repoPath}:`, apiError.message);
          enrichedRepos.push(repo); // Fallback to scraped data
        }
      }

      // 3. Save to JSON
      fs.writeFileSync(DATA_FILE, JSON.stringify(enrichedRepos, null, 2));
      console.log('Scrape completed and saved.');
      
      res.json({ success: true, count: enrichedRepos.length, data: enrichedRepos });
    } catch (error: any) {
      console.error('Scrape failed:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    // Serve static files with explicit UTF-8 charset for text-based files
    app.use(express.static(distPath, {
      setHeaders: (res, filePath) => {
        const ext = path.extname(filePath).toLowerCase();
        if (ext === '.html') {
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
        } else if (ext === '.js') {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        } else if (ext === '.css') {
          res.setHeader('Content-Type', 'text/css; charset=utf-8');
        } else if (ext === '.json') {
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
        }
      }
    }));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
