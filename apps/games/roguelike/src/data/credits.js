// バージョンとクレジット画面の中身（GD 210 章）。他者の素材を足したら、ここと、リポジトリ直下の LICENSE に書く。

/** 画面に出すバージョン。package.json（ルートとこのアプリ）と同じにする（test/credits.test.js で確かめる） */
export const VERSION = "0.9.0";

const AUTHOR = "りゅう";
const OFL = "SIL Open Font License, Version 1.1";

/**
 * 同梱しているフォント。file と licenseFile は fonts/ の中の名前、copyright は licenseFile の表示のまま。
 * @type {readonly Readonly<{ name: string, file: string, copyright: string, license: string, licenseFile: string }>[]}
 */
export const FONT_CREDITS = Object.freeze([
  Object.freeze({ name: "M PLUS Rounded 1c", file: "m-plus-rounded-1c-800.woff2", copyright: "Copyright 2016 The Rounded M+ Project Authors.", license: OFL, licenseFile: "OFL-MPlusRounded1c.txt" }),
  Object.freeze({ name: "DotGothic16", file: "dotgothic16.woff2", copyright: "Copyright 2020 The DotGothic16 Project Authors (https://github.com/fontworks-fonts/DotGothic16)", license: OFL, licenseFile: "OFL-DotGothic16.txt" }),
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
  copyright: `Copyright (c) 2026 ${AUTHOR}. All rights reserved.`,
  terms: "無断での利用・再配布を禁じます。",
  fonts: "使用フォント",
  fontNote: "タイトルロゴに使う文字だけを抜き出して同梱しています。",
  fullLicense: "ライセンス全文（別のタブで開く）",
});
