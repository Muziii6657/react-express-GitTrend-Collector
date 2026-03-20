import os
import json
import time
import asyncio
import httpx
from DrissionPage import ChromiumPage, ChromiumOptions
from dotenv import load_dotenv

# 加载环境变量 (用于 GitHub Token)
load_dotenv()

class GitHubTrendingCollector:
    def __init__(self, output_file="trending_repos.json"):
        self.output_file = output_file
        self.github_token = os.getenv("GITHUB_TOKEN")
        self.base_url = "https://github.com/trending"
        self.api_url = "https://api.github.com/repos"

    def scrape_trending_page(self):
        """
        使用 DrissionPage 模拟浏览器打开 GitHub Trending 页面
        处理 JS 动态加载并提取基础仓库信息
        """
        print("启动浏览器自动化引擎 (DrissionPage)...")
        
        # 配置浏览器选项 (无头模式)
        co = ChromiumOptions().headless(True)
        page = ChromiumPage(co)
        
        try:
            print(f"正在访问: {self.base_url}")
            page.get(self.base_url)
            
            # 等待页面关键元素加载 (处理动态加载)
            page.wait.ele_displayed('article.Box-row', timeout=15)
            
            # 提取仓库基础信息
            repos = []
            rows = page.eles('tag:article@class=Box-row')
            print(f"成功提取到 {len(rows)} 个趋势仓库。")
            
            for row in rows:
                title_link = row.ele('tag:h2').ele('tag:a')
                repo_path = title_link.attr('href').strip('/')
                description = row.ele('tag:p').text if row.ele('tag:p') else ""
                language_ele = row.ele('attr:itemprop=programmingLanguage')
                language = language_ele.text if language_ele else "Unknown"
                
                # 基础信息
                repos.append({
                    "repo_path": repo_path,
                    "name": repo_path.split('/')[-1],
                    "author": repo_path.split('/')[0],
                    "description": description,
                    "language": language,
                    "url": f"https://github.com/{repo_path}"
                })
            
            return repos
        
        except Exception as e:
            print(f"浏览器抓取失败: {e}")
            return []
        finally:
            page.quit()

    async def fetch_repo_details(self, client, repo):
        """
        使用 httpx 异步调用 GitHub 官方 API 获取深度数据
        """
        repo_path = repo["repo_path"]
        headers = {"User-Agent": "RepoRadar-Python-Collector"}
        if self.github_token:
            headers["Authorization"] = f"token {self.github_token}"
            
        try:
            url = f"{self.api_url}/{repo_path}"
            response = await client.get(url, headers=headers, timeout=10.0)
            
            if response.status_code == 200:
                data = response.json()
                # 数据增强
                repo.update({
                    "stars": data.get("stargazers_count", 0),
                    "forks": data.get("forks_count", 0),
                    "watchers": data.get("watchers_count", 0),
                    "open_issues": data.get("open_issues_count", 0),
                    "last_update": data.get("updated_at"),
                    "created_at": data.get("created_at"),
                    "license": data.get("license", {}).get("name") if data.get("license") else "None"
                })
                print(f"已增强数据: {repo_path}")
            else:
                print(f"API 调用失败 ({repo_path}): {response.status_code}")
                
        except Exception as e:
            print(f"获取 API 详情失败 ({repo_path}): {e}")
        
        return repo

    async def enrich_data_async(self, repos):
        """
        并发执行 API 请求以提升效率
        """
        print("启动异步请求引擎 (httpx) 进行数据增强...")
        async with httpx.AsyncClient() as client:
            tasks = [self.fetch_repo_details(client, repo) for repo in repos]
            return await asyncio.gather(*tasks)

    def save_data(self, data):
        """
        JSON 格式化本地持久化存储
        """
        try:
            # 确保目录存在
            os.makedirs(os.path.dirname(self.output_file) if os.path.dirname(self.output_file) else ".", exist_ok=True)
            
            with open(self.output_file, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False, indent=4)
            print(f"数据已成功保存至: {self.output_file}")
        except Exception as e:
            print(f"保存数据失败: {e}")

    def run(self):
        """
        主运行逻辑
        """
        start_time = time.time()
        
        # 1. 浏览器自动化抓取基础列表
        repos = self.scrape_trending_page()
        
        if not repos:
            print("未抓取到任何数据，程序终止。")
            return

        # 2. 异步 API 数据增强 (限制前 15 个以防频率限制)
        enriched_repos = asyncio.run(self.enrich_data_async(repos[:15]))
        
        # 3. 本地持久化存储
        self.save_data(enriched_repos)
        
        end_time = time.time()
        print(f"采集任务完成！总耗时: {end_time - start_time:.2f} 秒")

if __name__ == "__main__":
    collector = GitHubTrendingCollector(output_file="data/github_trending_python.json")
    collector.run()
