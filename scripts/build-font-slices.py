#!/usr/bin/env python
"""Slice LXGW Neo XiHei Screen Full (TTF) into unicode-range WOFF2 chunks.

Why: the full font is ~11.5 MB TTF (~4.5 MB WOFF2). Splitting it lets the
browser download only the slices a page actually renders, while keeping full
glyph coverage for arbitrary Chinese / Japanese text written in new posts.

Outputs:
  public/fonts/lxgw/lxgw-XXX.woff2
  src/app/fonts.css

Usage:
  python scripts/build-font-slices.py [path-to-ttf]
"""
from __future__ import annotations

import os
import re
import sys
import time
from collections import Counter

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_SRC = os.path.join(ROOT, ".font-tmp", "LXGWNeoXiHeiScreenFull.ttf")
OUT_DIR = os.path.join(ROOT, "public", "fonts", "lxgw")
CSS_OUT = os.path.join(ROOT, "src", "app", "fonts.css")

# Features used by the site (vertical seal text, punctuation widths, ligatures).
LAYOUT_FEATURES = [
    "vert", "vrt2", "liga", "ccmp", "locl", "calt", "dlig",
    "halt", "palt", "chws", "vhal", "vpal", "vchw", "fwid", "hwid",
]

# Rough frequency order of common Simplified Chinese characters. Used to pack
# frequently co-occurring characters into the same early slices.
COMMON_HAN = (
    "的一是不了在人有我他这个们中来上大为和国地到以说时要就出会可也你对生能而子那得于着下自之年过发后作里用道行所然家种事成方多经么去法学如都同现当没动面起看定天分还进好小部其些主样理心她本前开但因只从想实日军者意无力它与长把机十民第公此已工使情明性知全三又关点正业外将两高间由问很最重并物手应战向头文体政美相见被利什二等产或新己制身果加西斯月话合回特代内信表化老给世位次度门任常先海通教儿原东声提立及比员解水名真论处走义各入几口认条平系气题活尔更别打女变四神总何电数安少报才结反受目太量再感建务做接必场件计管期市直德资命山金指克许统区保至队形社便空决治展马科司五基眼书非则听白却界达光放强即像难且权思王象完设式色路记南品住告类求据程北边死张该交规万取拉格望觉术领共确传师观清今切院让识候带导争运笑飞风步改收根干造言联持组每济车亲极林服快办议往元英士证近失转夫令准布始怎呢存未远叫台单影具罗字爱击流备兵连调深商算质团集百需价花党华城石级整府离况亚请技际约示复病息究线似官火断精满支视消越器容照须九增研写称企八功吗包片史委乎查轻易早曾除农找装广显吧阿李标谈吃图念六引历首医局突专费号尽另周较注语仅考落青随选列武红响虽推势参希古众构房半节土投某案黑维革划敌致陈律足态护七兴派孩验责营星够章音跟志底站严巴例防族供效续施留讲型料终答紧黄绝奇察母京段依批群项故按河米围江织害斗双境客纪采举杀攻父苏密低朝友诉止细愿千值仍男钱破网热助倒育属坐帝限船脸职速刻乐否刚威毛状率甚独球般普怕弹校苦创假久错承印晚兰试股拿脑预谁益阳若哪微尼继送急血惊伤素药适波夜省初喜卫源食险待述陆习置居劳财环排福纳欢雷警获模充负云停木游龙树疑层冷洲冲射略范竟句室异激汉村哈策演简卡罪判担州静退既衣您宗积余痛检差富灵协角占配征修皮挥胜降阶审沉坚善妈刘读啊超免压银买皇养伊怀执副乱抗犯追帮宣佛岁航优怪香著田铁控税左右份穿艺背阵草脚概恶块顿敢守酒岛托央户烈洋哥索胡款靠评版宝座释景顾弟登货互付伯慢欧换闻危忙核暗姐介坏讨丽良序升监临亮露永呼味野架域沙掉括舰鱼杂误湾吉减编楚肯测败屋跑梦散温困剑渐封救贵枪缺楼县尚毫移娘朋画班智亦耳恩短掌恐遗固席松秘谢鲁遇康虑幸均销钟诗藏赶剧票损忽巨炮旧端探湖录叶春乡附吸予礼港雨呀板庭妇归睛饭额含顺输摇招婚脱补谓督毒油疗旅泽材灭逐莫笔亡鲜词圣择寻厂睡博勒烟授诺伦岸奥唐卖俄炸载洛健堂旁宫喝借君禁阴园谋避抓荣姑孙逃牙束跳顶玉镇雪午练迫爷篇肉嘴馆遍凡础洞卷坦牛宁纸诸训私庄祖丝翻暴森塔默握戏隐熟骨访弱蒙歌店鬼软典欲萨伙遭盘爸扩盖弄雄稳忘亿刺拥徒姆杨齐赛趣曲刀床迎冰虚玩析窗醒妻透购替塞努休虎扬途侵刑绿兄迅套贸毕唯谷轮库迹尤竞街促延震弃甲伟麻川申缓潜闪售灯针哲络抵朱埃抱鼓植纯夏忍页杰筑折郑贝尊吴秀混臣雅振染盛怒舞圆搞狂措姓残秋培迷诚宽宇猛摆梅毁伸摩盟末乃悲拍丁赵硬麦蒋操耶阻订彩抽赞魔纷沿喊违妹浪汇币丰蓝殊献桌洗督").replace("督", "")
# remove duplicates while keeping order
_seen: set[str] = set()
COMMON_HAN = "".join(ch for ch in COMMON_HAN if not (ch in _seen or _seen.add(ch)))

HAN_RE = re.compile(r"[㐀-䶿一-鿿豈-﫿]")


def collect_app_chars() -> Counter:
    """Characters actually used by the site's copy and UI, most used first."""
    counter: Counter = Counter()
    roots = [os.path.join(ROOT, "content"), os.path.join(ROOT, "src")]
    for base in roots:
        if not os.path.isdir(base):
            continue
        for dirpath, _dirs, files in os.walk(base):
            for name in files:
                if not name.endswith((".json", ".tsx", ".ts", ".css", ".md")):
                    continue
                if name == "fonts.css":
                    continue
                path = os.path.join(dirpath, name)
                try:
                    with open(path, encoding="utf-8") as fh:
                        text = fh.read()
                except OSError:
                    continue
                for ch in text:
                    if ord(ch) > 0x7F and ch not in "​﻿":
                        counter[ch] += 1
    return counter


def collect_home_chars() -> Counter:
    """Characters rendered on the home page: UI copy, about page, post titles/excerpts/tags.

    Kept separate from full post bodies so the first slices cover almost everything
    visible above the fold and in the article list, instead of being diluted by
    characters that only appear deep inside long technical posts.
    """
    import json

    counter: Counter = Counter()
    roots = [os.path.join(ROOT, "src"), os.path.join(ROOT, "content")]
    for base in roots:
        if not os.path.isdir(base):
            continue
        for dirpath, _dirs, files in os.walk(base):
            for name in files:
                if name == "posts.json" or not name.endswith((".json", ".tsx", ".ts", ".css", ".md")):
                    continue
                if name == "fonts.css":
                    continue
                try:
                    with open(os.path.join(dirpath, name), encoding="utf-8") as fh:
                        text = fh.read()
                except OSError:
                    continue
                for ch in text:
                    if ord(ch) > 0x7F and ch not in "\u200b\ufeff":
                        counter[ch] += 1
    try:
        with open(os.path.join(ROOT, "content", "posts.json"), encoding="utf-8") as fh:
            posts = json.load(fh)
        for post in posts:
            visible = " ".join([
                str(post.get("title", "")),
                str(post.get("excerpt", "")),
                str(post.get("author", "")),
                " ".join(post.get("tags", []) or []),
            ])
            for ch in visible:
                if ord(ch) > 0x7F:
                    counter[ch] += 6
    except (OSError, ValueError, TypeError):
        pass
    return counter


def take(items, size):
    out = []
    it = iter(items)
    while True:
        chunk = []
        try:
            while len(chunk) < size:
                chunk.append(next(it))
        except StopIteration:
            pass
        if not chunk:
            return out
        out.append(chunk)


def format_range(cps: list[int]) -> str:
    cps = sorted(set(cps))
    parts = []
    start = prev = cps[0]
    for cp in cps[1:]:
        if cp == prev + 1:
            prev = cp
            continue
        parts.append(f"U+{start:X}" if start == prev else f"U+{start:X}-{prev:X}")
        start = prev = cp
    parts.append(f"U+{start:X}" if start == prev else f"U+{start:X}-{prev:X}")
    return ", ".join(parts)


def make_subset(font_path: str, cps: list[int], out_path: str):
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = LAYOUT_FEATURES
    options.name_IDs = [1, 2, 4, 6]
    options.name_languages = [0x409]
    options.notdef_outline = True
    options.recalc_bounds = True
    options.drop_tables += ["DSIG"]
    font = TTFont(font_path, recalcTimestamp=False)
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=cps)
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(out_path)
    font.close()


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else DEFAULT_SRC
    if not os.path.isfile(src):
        print(f"font not found: {src}", file=sys.stderr)
        sys.exit(1)

    t0 = time.time()
    probe = TTFont(src, lazy=True)
    cmap = set(probe.getBestCmap().keys())
    probe.close()

    chunks: list[list[int]] = []
    assigned: set[int] = set()

    def add_chunk(cps):
        cps = [c for c in cps if c in cmap and c not in assigned]
        if not cps:
            return
        assigned.update(cps)
        chunks.append(cps)

    # 0) Latin, punctuation, full-width forms, currency, math.
    base_ranges = [
        (0x0020, 0x007E), (0x00A0, 0x00FF), (0x2000, 0x206F), (0x20A0, 0x20CF),
        (0x2100, 0x214F), (0x2190, 0x21FF), (0x2200, 0x22FF), (0x2460, 0x24FF),
        (0x25A0, 0x25FF), (0x2600, 0x26FF), (0x3000, 0x303F), (0xFF00, 0xFFEF),
    ]
    add_chunk([cp for cp in sorted(cmap) if any(a <= cp <= b for a, b in base_ranges)])

    # 2) Home-page slices: UI copy, about page, titles / excerpts / tags of every post.
    home = collect_home_chars()
    home_hot = [ch for ch, _ in home.most_common() if ord(ch) in cmap and ord(ch) not in assigned]
    for group in take(home_hot, 260):
        add_chunk([ord(c) for c in group])

    # 1) Kana kept apart so Chinese pages don't download it.
    add_chunk([cp for cp in sorted(cmap) if 0x3040 <= cp <= 0x30FF or 0x31F0 <= cp <= 0x31FF])

    # 3) Remaining characters used anywhere in the site's copy and post bodies.
    app = collect_app_chars()
    hot = [ch for ch, _ in app.most_common() if ord(ch) in cmap and ord(ch) not in assigned]
    for group in take(hot, 300):
        add_chunk([ord(c) for c in group])

    # 4) Other frequently used Han characters, in rough frequency order.
    common = [ch for ch in COMMON_HAN if ord(ch) in cmap and ord(ch) not in assigned]
    for group in take(common, 360):
        add_chunk([ord(c) for c in group])

    # 5) Everything else, by code point, in smaller cold slices so a rare glyph
    #    in a title doesn't pull a large file.
    rest = [cp for cp in sorted(cmap) if cp not in assigned]
    for group in take(rest, 320):
        add_chunk(group)

    os.makedirs(OUT_DIR, exist_ok=True)
    for old in os.listdir(OUT_DIR):
        if old.endswith(".woff2"):
            os.remove(os.path.join(OUT_DIR, old))

    css_lines = [
        "/* AUTO-GENERATED by scripts/build-font-slices.py — do not edit by hand.",
        "   Font: LXGW Neo XiHei Screen Full (霞鹜新晰黑 屏幕阅读版 补全), SIL OFL 1.1",
        "   https://github.com/lxgw/LxgwNeoXiZhi-Screen */",
        "",
    ]
    total_bytes = 0
    for idx, cps in enumerate(chunks):
        name = f"lxgw-{idx:03d}.woff2"
        out_path = os.path.join(OUT_DIR, name)
        make_subset(src, cps, out_path)
        size = os.path.getsize(out_path)
        total_bytes += size
        css_lines.append(
            "@font-face {\n"
            '  font-family: "LXGW Neo XiHei Screen";\n'
            "  font-style: normal;\n"
            "  font-weight: 400;\n"
            "  font-display: swap;\n"
            f'  src: url("/fonts/lxgw/{name}") format("woff2");\n'
            f"  unicode-range: {format_range(cps)};\n"
            "}"
        )
        print(f"  {name}: {len(cps):4d} glyphs, {size / 1024:6.1f} KB  ({idx + 1}/{len(chunks)})")

    os.makedirs(os.path.dirname(CSS_OUT), exist_ok=True)
    with open(CSS_OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(css_lines) + "\n")

    print(f"done: {len(chunks)} slices, {total_bytes / 1024 / 1024:.2f} MB total, {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
