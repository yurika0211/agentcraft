#!/usr/bin/env python3
"""
AgentCraft 资源采集统计图表生成器
生成资源分布、采集趋势、Agent 库存等可视化图表
"""

import json
import random
from datetime import datetime, timedelta
from pathlib import Path

# 使用 matplotlib 生成图表
import matplotlib.pyplot as plt
import matplotlib.dates as mdates
from matplotlib.font_manager import FontProperties
import numpy as np

# 设置中文字体
plt.rcParams['font.sans-serif'] = ['DejaVu Sans', 'Arial Unicode MS', 'SimHei', 'sans-serif']
plt.rcParams['axes.unicode_minus'] = False

# 输出目录
OUTPUT_DIR = Path("/root/.nanobot/workspace/generated/agentcraft/charts")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# 四种资源类型
RESOURCES = ['wood', 'stone', 'iron', 'diamond']
RESOURCE_LABELS = {'wood': 'Wood', 'stone': 'Stone', 'iron': 'Iron', 'diamond': 'Diamond'}
RESOURCE_COLORS = {'wood': '#8B4513', 'stone': '#808080', 'iron': '#CD7F32', 'diamond': '#00CED1'}

# 模拟数据生成
def generate_simulation_data():
    """生成模拟的 AgentCraft 游戏数据"""
    random.seed(42)  # 固定随机种子以便复现
    
    # 模拟 5 个 Agent
    agents = [f"Agent-{i+1}" for i in range(5)]
    
    # 模拟 7 天的采集数据
    start_date = datetime(2026, 4, 18)
    dates = [start_date + timedelta(days=i) for i in range(7)]
    
    # 每个 Agent 每天的采集量
    daily_gather = {}
    for agent in agents:
        daily_gather[agent] = []
        for day in range(7):
            day_data = {
                'wood': random.randint(50, 150),
                'stone': random.randint(30, 100),
                'iron': random.randint(10, 50),
                'diamond': random.randint(1, 10)
            }
            daily_gather[agent].append(day_data)
    
    # 当前库存总量
    total_inventory = {res: 0 for res in RESOURCES}
    for agent in agents:
        for day_data in daily_gather[agent]:
            for res in RESOURCES:
                total_inventory[res] += day_data[res]
    
    # 世界资源分布（100x100 网格中的资源点）
    world_resources = []
    for _ in range(200):  # 200 个资源点
        x = random.randint(0, 99)
        y = random.randint(0, 99)
        res_type = random.choice(RESOURCES)
        amount = random.randint(100, 1000)
        world_resources.append({
            'x': x, 'y': y, 'type': res_type, 'amount': amount
        })
    
    return {
        'agents': agents,
        'dates': dates,
        'daily_gather': daily_gather,
        'total_inventory': total_inventory,
        'world_resources': world_resources
    }

def create_resource_distribution_chart(data):
    """资源分布饼图"""
    fig, ax = plt.subplots(figsize=(10, 8))
    
    labels = [RESOURCE_LABELS[res] for res in RESOURCES]
    sizes = [data['total_inventory'][res] for res in RESOURCES]
    colors = [RESOURCE_COLORS[res] for res in RESOURCES]
    
    wedges, texts, autotexts = ax.pie(
        sizes, labels=labels, colors=colors, autopct='%1.1f%%',
        startangle=90, pctdistance=0.85
    )
    
    # 添加圆环效果
    centre_circle = plt.Circle((0, 0), 0.70, fc='white')
    fig.gca().add_artist(centre_circle)
    
    # 优化文字
    for autotext in autotexts:
        autotext.set_color('white')
        autotext.set_fontsize(12)
        autotext.set_weight('bold')
    
    ax.set_title('Total Resource Distribution (7 Days)', fontsize=16, fontweight='bold', pad=20)
    
    plt.tight_layout()
    output_path = OUTPUT_DIR / 'resource_distribution.png'
    plt.savefig(output_path, dpi=150, bbox_inches='tight')
    plt.close()
    print(f"✅ Generated: {output_path}")

def create_daily_trend_chart(data):
    """每日采集趋势折线图"""
    fig, ax = plt.subplots(figsize=(12, 6))
    
    dates = data['dates']
    
    # 每种资源的每日总量
    for res in RESOURCES:
        daily_totals = []
        for day in range(7):
            total = sum(data['daily_gather'][agent][day][res] for agent in data['agents'])
            daily_totals.append(total)
        
        ax.plot(dates, daily_totals, marker='o', linewidth=2, markersize=8,
                label=RESOURCE_LABELS[res], color=RESOURCE_COLORS[res])
    
    ax.set_xlabel('Date', fontsize=12)
    ax.set_ylabel('Resources Gathered', fontsize=12)
    ax.set_title('Daily Resource Gathering Trend', fontsize=16, fontweight='bold')
    ax.legend(fontsize=11)
    ax.grid(True, alpha=0.3)
    
    # 格式化 x 轴日期
    ax.xaxis.set_major_formatter(mdates.DateFormatter('%m/%d'))
    ax.xaxis.set_major_locator(mdates.DayLocator(interval=1))
    plt.xticks(rotation=45)
    
    plt.tight_layout()
    output_path = OUTPUT_DIR / 'daily_trend.png'
    plt.savefig(output_path, dpi=150, bbox_inches='tight')
    plt.close()
    print(f"✅ Generated: {output_path}")

def create_agent_comparison_chart(data):
    """Agent 采集量对比柱状图"""
    fig, axes = plt.subplots(2, 2, figsize=(14, 10))
    axes = axes.flatten()
    
    for idx, res in enumerate(RESOURCES):
        ax = axes[idx]
        agents = data['agents']
        totals = []
        
        for agent in agents:
            total = sum(day_data[res] for day_data in data['daily_gather'][agent])
            totals.append(total)
        
        bars = ax.bar(agents, totals, color=RESOURCE_COLORS[res], edgecolor='black', linewidth=1.5)
        
        # 添加数值标签
        for bar, val in zip(bars, totals):
            ax.text(bar.get_x() + bar.get_width()/2, bar.get_height() + 10,
                   str(val), ha='center', va='bottom', fontsize=10, fontweight='bold')
        
        ax.set_xlabel('Agent', fontsize=11)
        ax.set_ylabel('Total Gathered', fontsize=11)
        ax.set_title(f'{RESOURCE_LABELS[res]} by Agent', fontsize=14, fontweight='bold')
        ax.grid(True, alpha=0.3, axis='y')
    
    plt.tight_layout()
    output_path = OUTPUT_DIR / 'agent_comparison.png'
    plt.savefig(output_path, dpi=150, bbox_inches='tight')
    plt.close()
    print(f"✅ Generated: {output_path}")

def create_stacked_bar_chart(data):
    """堆叠柱状图 - 每个 Agent 的资源构成"""
    fig, ax = plt.subplots(figsize=(12, 6))
    
    agents = data['agents']
    bottom = np.zeros(len(agents))
    
    for res in RESOURCES:
        values = []
        for agent in agents:
            total = sum(day_data[res] for day_data in data['daily_gather'][agent])
            values.append(total)
        
        ax.bar(agents, values, bottom=bottom, label=RESOURCE_LABELS[res],
               color=RESOURCE_COLORS[res], edgecolor='black', linewidth=1)
        bottom += values
    
    ax.set_xlabel('Agent', fontsize=12)
    ax.set_ylabel('Total Resources', fontsize=12)
    ax.set_title('Resource Composition by Agent (7 Days)', fontsize=16, fontweight='bold')
    ax.legend(fontsize=11)
    ax.grid(True, alpha=0.3, axis='y')
    
    plt.tight_layout()
    output_path = OUTPUT_DIR / 'stacked_bar.png'
    plt.savefig(output_path, dpi=150, bbox_inches='tight')
    plt.close()
    print(f"✅ Generated: {output_path}")

def create_world_map_chart(data):
    """世界资源分布热力图"""
    fig, ax = plt.subplots(figsize=(10, 10))
    
    # 创建 100x100 网格
    grid = np.zeros((100, 100, 3))
    
    # 填充资源颜色
    for res_point in data['world_resources']:
        x, y = res_point['x'], res_point['y']
        res_type = res_point['type']
        amount = res_point['amount']
        
        # 根据资源量调整透明度
        alpha = min(1.0, amount / 1000)
        
        color = RESOURCE_COLORS[res_type]
        # 转换 hex 到 RGB
        rgb = tuple(int(color[i:i+2], 16) / 255 for i in (1, 3, 5))
        
        grid[x, y] = [c * alpha for c in rgb]
    
    # 显示热力图
    im = ax.imshow(grid, origin='lower', interpolation='nearest')
    
    ax.set_xlabel('X Coordinate', fontsize=12)
    ax.set_ylabel('Y Coordinate', fontsize=12)
    ax.set_title('World Resource Distribution (100x100 Grid)', fontsize=16, fontweight='bold')
    
    # 添加颜色图例
    from matplotlib.patches import Patch
    legend_elements = [
        Patch(facecolor=RESOURCE_COLORS['wood'], label='Wood'),
        Patch(facecolor=RESOURCE_COLORS['stone'], label='Stone'),
        Patch(facecolor=RESOURCE_COLORS['iron'], label='Iron'),
        Patch(facecolor=RESOURCE_COLORS['diamond'], label='Diamond')
    ]
    ax.legend(handles=legend_elements, loc='upper right', fontsize=11)
    
    plt.tight_layout()
    output_path = OUTPUT_DIR / 'world_map.png'
    plt.savefig(output_path, dpi=150, bbox_inches='tight')
    plt.close()
    print(f"✅ Generated: {output_path}")

def generate_summary_report(data):
    """生成数据摘要报告"""
    report = []
    report.append("# AgentCraft Resource Statistics Summary\n")
    report.append(f"**Generated**: {datetime.now().strftime('%Y-%m-%d %H:%M')}\n")
    report.append(f"**Simulation Period**: 7 days (2026-04-18 to 2026-04-24)\n")
    report.append(f"**Active Agents**: {len(data['agents'])}\n\n")
    
    report.append("## Total Resource Inventory\n")
    report.append("| Resource | Total Amount | Percentage |")
    report.append("|----------|--------------|------------|")
    
    total_all = sum(data['total_inventory'].values())
    for res in RESOURCES:
        amount = data['total_inventory'][res]
        pct = (amount / total_all) * 100
        report.append(f"| {RESOURCE_LABELS[res]} | {amount:,} | {pct:.1f}% |")
    
    report.append(f"\n**Grand Total**: {total_all:,} resources\n\n")
    
    report.append("## Per-Agent Statistics\n")
    report.append("| Agent | Wood | Stone | Iron | Diamond | Total |")
    report.append("|-------|------|-------|------|---------|-------|")
    
    for agent in data['agents']:
        totals = {res: sum(day_data[res] for day_data in data['daily_gather'][agent]) 
                  for res in RESOURCES}
        agent_total = sum(totals.values())
        report.append(f"| {agent} | {totals['wood']:,} | {totals['stone']:,} | "
                     f"{totals['iron']:,} | {totals['diamond']:,} | {agent_total:,} |")
    
    report.append("\n## Daily Average (All Agents)\n")
    for res in RESOURCES:
        daily_avg = sum(
            sum(data['daily_gather'][agent][day][res] for agent in data['agents'])
            for day in range(7)
        ) / 7
        report.append(f"- **{RESOURCE_LABELS[res]}**: {daily_avg:.0f} units/day")
    
    return "\n".join(report)

def main():
    print("🎮 AgentCraft Resource Visualization Generator")
    print("=" * 50)
    
    # 生成模拟数据
    print("\n📊 Generating simulation data...")
    data = generate_simulation_data()
    
    # 生成图表
    print("\n📈 Creating charts...")
    create_resource_distribution_chart(data)
    create_daily_trend_chart(data)
    create_agent_comparison_chart(data)
    create_stacked_bar_chart(data)
    create_world_map_chart(data)
    
    # 生成摘要报告
    print("\n📝 Generating summary report...")
    report = generate_summary_report(data)
    report_path = OUTPUT_DIR / 'summary.md'
    report_path.write_text(report)
    print(f"✅ Generated: {report_path}")
    
    # 保存原始数据
    data_path = OUTPUT_DIR / 'simulation_data.json'
    with open(data_path, 'w') as f:
        # 转换日期为字符串
        export_data = data.copy()
        export_data['dates'] = [d.strftime('%Y-%m-%d') for d in data['dates']]
        json.dump(export_data, f, indent=2)
    print(f"✅ Generated: {data_path}")
    
    print("\n" + "=" * 50)
    print("✅ All charts generated successfully!")
    print(f"📁 Output directory: {OUTPUT_DIR}")

if __name__ == '__main__':
    main()
