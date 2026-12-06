// 動物ごとの走りの数値。手ざわりの調整はここだけで行う。
// topSpeed m/s, accel m/s², grip 横グリップ倍率, driftGrip ドリフト中に速度を保つ割合,
// braceBrake 踏ん張りブレーキ m/s², mizoYawBoost 溝落とし中の旋回の強さ,
// mizoWindow 溝から外れてもタップが効く猶予 s, turnRate ハンドルの効き rad/s
export const PARAMS = {
  kobitokaba: { topSpeed: 30.6, accel: 8.3, grip: 1.3, driftGrip: 0.45, braceBrake: 12.5, mizoYawBoost: 1.8, mizoWindow: 0.25, turnRate: 2.0 },
  rhino: { topSpeed: 34.8, accel: 9.7, grip: 0.9, driftGrip: 0.35, braceBrake: 9.7, mizoYawBoost: 1.0, mizoWindow: 0.15, turnRate: 1.1 },
  // キリン: 高速コーナーに強い（グリップ高）が、ハンドルの効きが弱く急カーブでもたつく
  giraffe: { topSpeed: 33.4, accel: 8.3, grip: 1.15, driftGrip: 0.4, braceBrake: 11.1, mizoYawBoost: 1.0, mizoWindow: 0.15, turnRate: 0.85 },
  // ゴリラ: ヘアピンでガードレールをつかんで回る（grab）
  gorilla: { topSpeed: 33.4, accel: 9.7, grip: 1.1, driftGrip: 0.45, braceBrake: 12.5, mizoYawBoost: 1.2, mizoWindow: 0.2, turnRate: 1.4 },
  // パンダ: 溝落としの名手
  panda: { topSpeed: 32.0, accel: 9.0, grip: 1.15, driftGrip: 0.45, braceBrake: 12.5, mizoYawBoost: 1.8, mizoWindow: 0.25, turnRate: 1.5 },
  // カバ（本家）: なんでもうまい
  legend: { topSpeed: 30.6, accel: 8.6, grip: 1.3, driftGrip: 0.45, braceBrake: 12.5, mizoYawBoost: 1.8, mizoWindow: 0.25, turnRate: 2.0 },
  kaba: { topSpeed: 29.6, accel: 9.0, grip: 1.25, driftGrip: 0.45, braceBrake: 12.5, mizoYawBoost: 1.8, mizoWindow: 0.25, turnRate: 1.5 },
};

// 共通の定数
export const LATERAL_G = 12; // grip 1.0 のときに出せる横加速度 m/s²
export const DRIFT_TURN_BONUS = 1.5; // ドリフト中は体を振って曲がれる
export const DRIFT_EXIT = 0.6; // 踏ん張りを離してから run に戻るまで s
export const MIZO_TIME = 0.6; // 溝落としの持続 s
export const BUMP_TIME = 0.3;
export const MIN_SPEED = 4;
export const GRAB_TIME = 0.3; // ガードレールをつかんでいる時間（つかみ直すと延びる）
export const GRAB_KEEP = 1.0; // つかんで回る間の速度の残り（1秒あたり）

// ドリフトを放したときの加速（長くドリフトしたほど強い）
export const BOOST_TIME = 0.8; // 秒
export const BOOST_MIN_DRIFT = 0.4; // これより短いドリフトでは加速しない
export const BOOST_FULL_DRIFT = 1.5; // これ以上ドリフトすると最大
export const BOOST_ACCEL = 7; // 最大のときに足される加速 m/s²
export const BOOST_CAP = 1.08; // 最高速の何倍まで出せるか
