// 動物ごとの走りの数値。手ざわりの調整はここだけで行う。
// topSpeed m/s, accel m/s², grip 横グリップ倍率, driftGrip ドリフト中に速度を保つ割合,
// braceBrake 踏ん張りブレーキ m/s², mizoYawBoost 溝落とし中の旋回の強さ,
// mizoWindow 溝から外れてもタップが効く猶予 s, turnRate ハンドルの効き rad/s
export const PARAMS = {
  kobitokaba: { topSpeed: 22, accel: 6, grip: 1.0, driftGrip: 0.45, braceBrake: 9, mizoYawBoost: 1.8, mizoWindow: 0.25, turnRate: 1.6 },
  rhino: { topSpeed: 25, accel: 7, grip: 0.75, driftGrip: 0.35, braceBrake: 7, mizoYawBoost: 1.0, mizoWindow: 0.15, turnRate: 1.1 },
};

// 共通の定数
export const LATERAL_G = 12; // grip 1.0 のときに出せる横加速度 m/s²
export const DRIFT_TURN_BONUS = 1.5; // ドリフト中は体を振って曲がれる
export const DRIFT_EXIT = 0.6; // 踏ん張りを離してから run に戻るまで s
export const MIZO_TIME = 0.6; // 溝落としの持続 s
export const BUMP_TIME = 0.3;
export const MIN_SPEED = 4;
