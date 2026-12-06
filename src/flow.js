// 画面に戻ったときの扱い。走っている最中なら、いきなり再開せず「再開」を押してもらう。
export function resumeAction(phase) {
  return phase === 'running' || phase === 'count' ? 'askResume' : 'continue';
}
