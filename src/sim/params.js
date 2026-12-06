// 動物ごとの走りの数値。手ざわりの調整はここだけで行う。
// topSpeed m/s, accel m/s², grip 横グリップ倍率, driftGrip ドリフト中に速度を保つ割合,
// braceBrake 踏ん張りブレーキ m/s², mizoYawBoost 溝落とし中の旋回の強さ,
// mizoWindow 溝から外れてもタップが効く猶予 s, turnRate ハンドルの効き rad/s
export const PARAMS = {
  kobitokaba: { topSpeed: 22, accel: 6, grip: 1.0, driftGrip: 0.45, braceBrake: 9, mizoYawBoost: 1.8, mizoWindow: 0.25, turnRate: 1.6 },
  rhino: { topSpeed: 25, accel: 7, grip: 0.75, driftGrip: 0.35, braceBrake: 7, mizoYawBoost: 1.0, mizoWindow: 0.15, turnRate: 1.1 },
  // キリン: 高速コーナーに強い（グリップ高）が、ハンドルの効きが弱く急カーブでもたつく
  giraffe: { topSpeed: 24, accel: 6, grip: 1.0, driftGrip: 0.4, braceBrake: 8, mizoYawBoost: 1.0, mizoWindow: 0.15, turnRate: 0.85 },
  // ゴリラ: ヘアピンでガードレールをつかんで回る（grab）
  gorilla: { topSpeed: 24, accel: 7, grip: 0.9, driftGrip: 0.45, braceBrake: 9, mizoYawBoost: 1.2, mizoWindow: 0.2, turnRate: 1.4 },
  // パンダ: 溝落としの名手
  panda: { topSpeed: 23, accel: 6.5, grip: 0.95, driftGrip: 0.45, braceBrake: 9, mizoYawBoost: 1.8, mizoWindow: 0.25, turnRate: 1.5 },
  // カバ（本家）: なんでもうまい
  kaba: { topSpeed: 22.5, accel: 6.5, grip: 0.95, driftGrip: 0.45, braceBrake: 9, mizoYawBoost: 1.8, mizoWindow: 0.25, turnRate: 1.5 },
};

// 共通の定数
export const LATERAL_G = 12; // grip 1.0 のときに出せる横加速度 m/s²
export const DRIFT_TURN_BONUS = 1.5; // ドリフト中は体を振って曲がれる
export const DRIFT_EXIT = 0.6; // 踏ん張りを離してから run に戻るまで s
export const MIZO_TIME = 0.6; // 溝落としの持続 s
export const BUMP_TIME = 0.3;
export const MIN_SPEED = 4;
export const GRAB_TIME = 0.3; // ガードレールをつかんでいる時間（つかみ直すと延びる）
export const GRAB_KEEP = 0.99; // つかんで回る間の速度の残り（1秒あたり）
