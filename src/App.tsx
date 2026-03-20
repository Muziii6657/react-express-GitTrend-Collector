import React, { useState, useEffect } from 'react';
import { 
  Github, 
  Star, 
  GitFork, 
  RefreshCw, 
  Search, 
  Filter, 
  ExternalLink, 
  Code2,
  Calendar,
  Shield,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Repo {
  repoPath: string;
  name: string;
  author: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  url: string;
  watchers?: number;
  open_issues?: number;
  last_update?: string;
  created_at?: string;
  license?: string;
}

export default function App() {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [filterLang, setFilterLang] = useState('\u5168\u90e8');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'stars' | 'forks'>('stars');

  const sanitizeText = (text?: string) => (text || '').replace(/\uFFFD/g, '').trim();

  const fetchTrending = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/trending');
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Server responded with ${res.status}: ${text.substring(0, 100)}`);
      }
      const data = await res.json();
      setRepos(data);
    } catch (err: any) {
      console.error('Failed to fetch data:', err);
      // On initial load failure, keep UI usable and allow manual scrape.
      if (repos.length === 0 && !err.message.includes('Unexpected token')) {
        console.warn('Initial fetch failed, might need first scrape.');
      }
    } finally {
      setLoading(false);
    }
  };

  const triggerScrape = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/scrape', { method: 'POST' });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Scrape failed with ${res.status}: ${text.substring(0, 100)}`);
      }
      const result = await res.json();
      if (result.success) {
        setRepos(result.data);
      } else {
        alert('Scrape failed: ' + result.error);
      }
    } catch (err: any) {
      console.error('Scrape error:', err);
      alert('Scrape error: ' + err.message);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTrending();
  }, []);

  useEffect(() => {
    document.title = '\u0047\u0069\u0074\u0048\u0075\u0062 \u70ed\u95e8\u8d8b\u52bf\u91c7\u96c6\u5668';
  }, []);

  const uniqueLangs = new Set<string>();
  repos.forEach(r => { if (r.language) uniqueLangs.add(r.language); });
  const languages: string[] = ['\u5168\u90e8', ...Array.from(uniqueLangs)];

  const filteredRepos = repos
    .filter(r => {
      const matchesLang = filterLang === '\u5168\u90e8' || r.language === filterLang;
      const matchesSearch = r.repoPath.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           sanitizeText(r.description).toLowerCase().includes(searchQuery.toLowerCase());
      return matchesLang && matchesSearch;
    })
    .sort((a, b) => (b[sortBy] || 0) - (a[sortBy] || 0));

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 md:p-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter uppercase leading-none mb-4">
            GitHub <br /> {'\u70ed\u95e8\u8d8b\u52bf'}
          </h1>
          <p className="font-mono text-xs opacity-60 uppercase tracking-widest">
            {'\u6df7\u5408\u91c7\u96c6\u7cfb\u7edf / \u7f51\u9875\u89e3\u6790 + REST API \u589e\u5f3a'}
          </p>
        </div>
        
        <div className="flex flex-wrap gap-4">
          <button 
            onClick={triggerScrape}
            disabled={refreshing}
            className={`flex items-center gap-2 px-6 py-3 border border-[#141414] rounded-full hover:bg-[#141414] hover:text-[#E4E3E0] transition-all active:scale-95 disabled:opacity-50 ${refreshing ? 'animate-pulse' : ''}`}
          >
            <RefreshCw size={18} className={refreshing ? 'animate-spin' : ''} />
            <span className="font-bold uppercase text-sm">{refreshing ? '\u6b63\u5728\u6293\u53d6...' : '\u5237\u65b0\u5217\u8868'}</span>
          </button>
        </div>
      </header>

      {/* Controls */}
      <section className="border-b border-[#141414] p-6 grid grid-cols-1 md:grid-cols-4 gap-6 bg-[#E4E3E0]/80 backdrop-blur sticky top-0 z-10">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-40" size={18} />
          <input 
            type="text" 
            placeholder={'\u641c\u7d22\u4ed3\u5e93\u540d\u79f0\u6216\u63cf\u8ff0...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-transparent border-b border-[#141414]/20 focus:border-[#141414] outline-none font-mono text-sm placeholder:opacity-30"
          />
        </div>

        <div className="flex items-center gap-3">
          <Filter size={18} className="opacity-40" />
          <select 
            value={filterLang}
            onChange={(e) => setFilterLang(e.target.value)}
            className="bg-transparent border-b border-[#141414]/20 focus:border-[#141414] outline-none font-mono text-sm cursor-pointer py-2 flex-1"
          >
            {languages.map(lang => (
              <option key={lang} value={lang}>{lang === '\u5168\u90e8' ? '\u6240\u6709\u8bed\u8a00' : lang.toUpperCase()}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <Code2 size={18} className="opacity-40" />
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'stars' | 'forks')}
            className="bg-transparent border-b border-[#141414]/20 focus:border-[#141414] outline-none font-mono text-sm cursor-pointer py-2 flex-1"
          >
            <option value="stars">{'\u6309\u661f\u6807\u6570\u6392\u5e8f (STARS)'}</option>
            <option value="forks">{'\u6309\u5206\u53c9\u6570\u6392\u5e8f (FORKS)'}</option>
          </select>
        </div>

        <div className="flex items-center justify-end font-mono text-xs opacity-60">
          {'\u5171\u627e\u5230'} {filteredRepos.length} {'\u4e2a\u9879\u76ee'}
        </div>
      </section>

      {/* Main Content */}
      <main className="p-0">
        {loading ? (
          <div className="p-20 flex flex-col items-center justify-center gap-4">
            <RefreshCw size={48} className="animate-spin opacity-20" />
            <p className="font-mono text-sm animate-pulse">{'\u6b63\u5728\u52a0\u8f7d\u6570\u636e...'}</p>
          </div>
        ) : filteredRepos.length > 0 ? (
          <div className="divide-y divide-[#141414]">
            <AnimatePresence mode="popLayout">
              {filteredRepos.map((repo, idx) => (
                <motion.div 
                  key={repo.repoPath}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group flex flex-col md:flex-row hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors duration-300"
                >
                  {/* Rank & Basic Info */}
                  <div className="p-6 md:p-10 md:w-1/3 border-b md:border-b-0 md:border-r border-[#141414]">
                    <div className="flex items-center gap-4 mb-4">
                      <span className="font-mono text-4xl opacity-20 group-hover:opacity-40">{(idx + 1).toString().padStart(2, '0')}</span>
                      <div className="px-2 py-1 border border-current rounded text-[10px] font-bold uppercase tracking-widest">
                        {repo.language || '\u672a\u77e5\u8bed\u8a00'}
                      </div>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold tracking-tight break-all mb-2">
                      {repo.name}
                    </h2>
                    <p className="font-mono text-xs opacity-60 mb-6">
                      {'\u4f5c\u8005\uff1a'}{repo.author}
                    </p>
                    <div className="flex flex-wrap gap-4">
                      <div className="flex items-center gap-1.5">
                        <Star size={14} className="opacity-60" />
                        <span className="font-mono text-sm font-bold">{repo.stars.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <GitFork size={14} className="opacity-60" />
                        <span className="font-mono text-sm font-bold">{repo.forks.toLocaleString()}</span>
                      </div>
                      {repo.watchers !== undefined && (
                        <div className="flex items-center gap-1.5">
                          <Eye size={14} className="opacity-60" />
                          <span className="font-mono text-sm font-bold">{repo.watchers.toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Description & Details */}
                  <div className="p-6 md:p-10 flex-1 flex flex-col justify-between gap-8">
                    <div>
                      <p className="text-lg md:text-xl leading-relaxed mb-6 max-w-2xl">
                        {sanitizeText(repo.description) || '\u8be5\u9879\u76ee\u6682\u65e0\u63cf\u8ff0\u3002'}
                      </p>
                      
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                        {repo.license && (
                          <div className="flex flex-col gap-1">
                            <span className="font-mono text-[10px] opacity-40 uppercase tracking-widest flex items-center gap-1">
                              <Shield size={10} /> {'\u8bb8\u53ef\u8bc1'}
                            </span>
                            <span className="text-sm font-medium">{repo.license}</span>
                          </div>
                        )}
                        {repo.created_at && (
                          <div className="flex flex-col gap-1">
                            <span className="font-mono text-[10px] opacity-40 uppercase tracking-widest flex items-center gap-1">
                              <Calendar size={10} /> {'\u521b\u5efa\u65f6\u95f4'}
                            </span>
                            <span className="text-sm font-medium">{new Date(repo.created_at).toLocaleDateString('zh-CN')}</span>
                          </div>
                        )}
                        {repo.last_update && (
                          <div className="flex flex-col gap-1">
                            <span className="font-mono text-[10px] opacity-40 uppercase tracking-widest flex items-center gap-1">
                              <RefreshCw size={10} /> {'\u6700\u540e\u66f4\u65b0'}
                            </span>
                            <span className="text-sm font-medium">{new Date(repo.last_update).toLocaleDateString('zh-CN')}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <a 
                        href={repo.url} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center gap-2 px-6 py-3 border border-current rounded-full hover:bg-[#E4E3E0] hover:text-[#141414] transition-all font-bold uppercase text-xs"
                      >
                        {'\u5728 GitHub \u4e0a\u67e5\u770b'} <ExternalLink size={14} />
                      </a>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="p-20 text-center flex flex-col items-center gap-6">
            <Github size={64} className="opacity-10" />
            <div className="space-y-2">
              <p className="text-2xl font-bold opacity-40">{'\u5c1a\u672a\u91c7\u96c6\u5230\u6570\u636e'}</p>
              <p className="font-mono text-xs opacity-30">{'\u70b9\u51fb\u53f3\u4e0a\u89d2\u7684\u201c\u5237\u65b0\u5217\u8868\u201d\u6309\u94ae\u5f00\u59cb\u6293\u53d6 GitHub \u70ed\u95e8\u9879\u76ee'}</p>
            </div>
            <button 
              onClick={triggerScrape}
              className="px-8 py-4 bg-[#141414] text-[#E4E3E0] rounded-full font-bold uppercase text-sm hover:scale-105 transition-transform"
            >
              {'\u5f00\u59cb\u9996\u6b21\u6293\u53d6'}
            </button>
          </div>
        ) }
      </main>

      {/* Footer */}
      <footer className="border-t border-[#141414] p-10 flex flex-col md:flex-row justify-between items-center gap-6 opacity-40">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em]">
          {'GitHub \u6df7\u5408\u91c7\u96c6\u5668'} &copy; 2026
        </div>
        <div className="flex gap-8 font-mono text-[10px] uppercase tracking-[0.2em]">
          <span>{'\u7f51\u9875\u81ea\u52a8\u5316\u6293\u53d6'}</span>
          <span>{'REST API \u6570\u636e\u589e\u5f3a'}</span>
          <span>{'JSON \u6301\u4e45\u5316\u5b58\u50a8'}</span>
        </div>
      </footer>
    </div>
  );
}
