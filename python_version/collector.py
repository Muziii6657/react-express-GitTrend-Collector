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

    def scrape_trending_page(self, language=""):
        """
        使用 DrissionPage 模拟浏览器打开 GitHub Trending 页面
        支持语言过滤 (例如: python, javascript)
        """
        target_url = f"{self.base_url}/{language}" if language else self.base_url
        print(f"启动浏览器自动化引擎 (DrissionPage)... 目标: {target_url}")
        
        # 配置浏览器选项 (无头模式)
        co = ChromiumOptions().headless(True)
        page = ChromiumPage(co)
        
        try:
            page.get(target_url)
            
            # 等待页面关键元素加载 (处理动态加载)
            page.wait.ele_displayed('article.Box-row', timeout=15)
            
            # 提取仓库基础信息
            repos = []
            rows = page.eles('tag:article@class=Box-row')
            print(f"成功提取到 {len(rows)} 个趋势仓库。")
            
            for row in rows:
                try:
                    title_link = row.ele('tag:h2').ele('tag:a')
                    href = title_link.attr('href')
                    
                    # 极其稳健的路径提取逻辑
                    repo_path = href.split('github.com/')[-1].strip('/') if 'github.com/' in href else href.strip('/')
                    
                    # 过滤掉非仓库链接 (如 /trending)
                    if '/' not in repo_path or repo_path.count('/') > 1:
                        continue

                    description = row.ele('tag:p').text if row.ele('tag:p') else ""
                    language_ele = row.ele('attr:itemprop=programmingLanguage')
                    language_name = language_ele.text if language_ele else "Unknown"
                    
                    # 基础信息
                    repos.append({
                        "repo_path": repo_path,
                        "name": repo_path.split('/')[-1],
                        "author": repo_path.split('/')[0],
                        "description": description,
                        "language": language_name,
                        "url": f"https://github.com/{repo_path}"
                    })
                except:
                    continue
            
            return repos
        
        except Exception as e:
            print(f"浏览器抓取失败: {e}")
            return []
        finally:
            page.quit()

    async def fetch_repo_details(self, client, repo, semaphore):
        """
        使用 httpx 异步调用 GitHub 官方 API 获取深度数据
        使用信号量限制并发，防止卡顿
        """
        async with semaphore:
            repo_path = repo["repo_path"]
            headers = {
                "User-Agent": "RepoRadar-Python-Collector",
                "Accept": "application/vnd.github.v3+json"
            }
            if self.github_token:
                headers["Authorization"] = f"token {self.github_token}"
                
            try:
                url = f"{self.api_url}/{repo_path}"
                response = await client.get(url, headers=headers, timeout=10.0)
                
                if response.status_code == 200:
                    data = response.json()
                    # 数据增强：从 API 获取最准确的语言和统计数据
                    repo.update({
                        "language": data.get("language") or repo.get("language", "Unknown"),
                        "stars": data.get("stargazers_count", 0),
                        "forks": data.get("forks_count", 0),
                        "watchers": data.get("watchers_count", 0),
                        "open_issues": data.get("open_issues_count", 0),
                        "last_update": data.get("updated_at"),
                        "created_at": data.get("created_at"),
                        "license": data.get("license", {}).get("name") if data.get("license") else "None"
                    })
                    print(f"[{repo_path}] 数据增强成功")
                elif response.status_code == 403:
                    print(f"[{repo_path}] 触发速率限制 (403)")
                else:
                    print(f"[{repo_path}] API 返回状态码: {response.status_code}")
                    
            except Exception as e:
                print(f"[{repo_path}] 请求异常: {e}")
            
            return repo

    async def enrich_data_async(self, repos):
        """
        并发执行 API 请求，增加信号量控制和进度显示
        """
        print(f"正在为 {len(repos)} 个仓库进行深度数据采集...")
        
        # 限制并发数为 5，防止网络拥塞或被封
        semaphore = asyncio.Semaphore(5)
        
        async with httpx.AsyncClient() as client:
            tasks = [self.fetch_repo_details(client, repo, semaphore) for repo in repos]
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

    def run(self, language=""):
        """
        主运行逻辑，支持传入语言参数
        """
        start_time = time.time()
        
        # 1. 浏览器自动化抓取基础列表
        repos = self.scrape_trending_page(language)
        
        if not repos:
            print("未抓取到任何数据，程序终止。")
            return

        # 2. 异步 API 数据增强 (移除限制，抓取全部)
        enriched_repos = asyncio.run(self.enrich_data_async(repos))
        
        # 3. 本地持久化存储
        self.save_data(enriched_repos)
        
        end_time = time.time()
        print(f"采集任务完成！总耗时: {end_time - start_time:.2f} 秒")

if __name__ == "__main__":
    import sys
    # 支持从命令行接收语言参数: python collector.py python
    lang_arg = sys.argv[1] if len(sys.argv) > 1 else ""
    collector = GitHubTrendingCollector(output_file="data/github_trending_python.json")
    collector.run(lang_arg)
