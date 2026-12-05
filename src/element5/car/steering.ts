import { CAR } from "./constants";

// When a car turns, the inside wheel has to turn more sharply than the outside one,
// because they follow circles of different sizes (Ackermann steering geometry).
// Takes the average steering angle and returns [innerAngle, outerAngle].
export function calculateWheelAngles(averageAngle: number): [number, number] {
  const avgRadius = CAR.wheelbase / Math.tan(averageAngle); // Infinity when going straight, which gives angles of 0
  const innerRadius = avgRadius - CAR.trackWidth / 2;
  const outerRadius = avgRadius + CAR.trackWidth / 2;

  const innerAngle = Math.atan(CAR.wheelbase / innerRadius);
  const outerAngle = Math.atan(CAR.wheelbase / outerRadius);

  return [innerAngle, outerAngle];
}