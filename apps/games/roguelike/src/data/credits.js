// バージョンとクレジット画面の中身（GD 210 章）。他者の素材を足したら、ここと、リポジトリ直下の LICENSE に書く。

/** 画面に出すバージョン。package.json（ルートとこのアプリ）と同じにする（test/credits.test.js で確かめる） */
export const VERSION = "0.9.0";

/** 制作者名の正本。package.json の author と LICENSE も同じ名前にする（test/credits.test.js で確かめる） */
export const AUTHOR = "りゅうとモンスター工房";
/** 著作権の表示に使う権利者の名前 */
const RIGHTS_HOLDER = `りゅう（${AUTHOR}）`;
const OFL = "SIL Open Font License, Version 1.1";

/**
 * 同梱しているフォント。files と licenseFile は fonts/ の中の名前、copyright は licenseFile の表示のまま。
 * @type {readonly Readonly<{ name: string, files: readonly string[], copyright: string, license: string, licenseFile: string }>[]}
 */
export const FONT_CREDITS = Object.freeze([
  Object.freeze({ name: "M PLUS Rounded 1c", files: Object.freeze(["game-text-bold.woff2", "game-text-medium.woff2", "m-plus-rounded-1c-800.woff2"]), copyright: "Copyright 2016 The Rounded M+ Project Authors.", license: OFL, licenseFile: "OFL-MPlusRounded1c.txt" }),
  Object.freeze({ name: "DotGothic16", files: Object.freeze(["dotgothic16.woff2"]), copyright: "Copyright 2020 The DotGothic16 Project Authors (https://github.com/fontworks-fonts/DotGothic16)", license: OFL, licenseFile: "OFL-DotGothic16.txt" }),
]);

/**
 * 他者が作ったプログラム。file はリポジトリ直下からの場所。
 * @type {readonly Readonly<{ name: string, author: string, license: string, url: string, file: string }>[]}
 */
export const CODE_CREDITS = Object.freeze([
  Object.freeze({ name: "mulberry32", author: "Written in 2017 by Tommy Ettinger", license: "CC0 1.0 Universal (Public Domain Dedication)", url: "https://gist.github.com/tommyettinger/46a874533244883189143505d203312c", file: "packages/rng/src/index.js" }),
]);

/** フォントとライセンス文書の置き場所（index.html から） */
export const FONT_DIR = "./fonts/";

/** 画面の文言 */
export const CREDITS_TEXT = Object.freeze({
  title: "クレジット",
  version: `v${VERSION}`,
  /** @param {string} game */
  heading: (game) => `${game}　v${VERSION}`,
  author: "制作",
  authorName: AUTHOR,
  copyright: `Copyright (c) 2026 ${RIGHTS_HOLDER}. All rights reserved.`,
  terms: "無断での利用・再配布を禁じます。",
  fonts: "使用フォント",
  fontNote: "使う文字だけを抜き出して同梱しています。M PLUS Rounded 1c は画面の文字とタイトルロゴ、DotGothic16 はタイトルロゴに使っています。",
  code: "使用プログラム",
  codeNote: "乱数の計算に使っています。",
  source: "出典（別のタブで開く）",
  fullLicense: "ライセンス全文（別のタブで開く）",
});
