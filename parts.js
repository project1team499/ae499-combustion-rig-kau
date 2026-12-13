/* name, material, what it does, short name for links (#part-...) */
window.PARTS = [
 ['Air inlet', 'Stainless steel', 'The combustion air enters here. Four ports on top take sensors for temperature and pressure.', 'inlet'],
 ['Fuel line', 'Steel tube', 'Brings the LPG along the middle of the inlet to the swirler.', 'fuel'],
 ['Swirler', 'Hastelloy C-276', '12 curved vanes turn all the air one way. Its swirl number is 0.63 at the outlet, enough to pull hot gas back and hold the flame.', 'swirler'],
 ['Swirler holders', 'Hastelloy C-276', 'Three parts that keep the swirler in place. Remove four bolts and the whole set slides out, so another swirler can go in.', 'holders'],
 ['Liner', 'Hastelloy C-276', 'The box around the flame, 60 × 60 mm inside. Its hot face is at 1210.92 K, so it needs a nickel alloy.', 'liner'],
 ['Liner windows', 'Sapphire, 135 × 35 × 6 mm', 'These windows face the flame. Sapphire stays strong when it is hot.', 'liner-window'],
 ['Pressure vessel', 'Stainless steel 316, 19 mm walls', 'Holds the pressure, up to 8 bar. The cooling air keeps its inner face at 694.17 K.', 'vessel'],
 ['Vessel windows', 'Fused silica, 60 × 25 × 8 mm', 'They carry the pressure. They line up with the liner windows, so light can cross the flame.', 'vessel-window'],
 ['Cooling air system', 'Pipes, hoses and air frames', 'Brings 0.20 kg of air every second into the gap between the liner and the vessel.', 'cooling'],
 ['Spark plug', 'Ceramic and steel', 'Lights the mixture once. After that the flame keeps itself lit.', 'spark'],
 ['Exhaust', 'Stainless steel 316', 'The hot gas leaves the chamber here. Four more ports take sensors.', 'exhaust'],
 ['Relief branch', 'Stainless steel', 'The safety valve on top opens at 8.5 bar. If it fails, the safety plate on the side bursts at 9.0 bar.', 'relief'],
 ['Pressure screw', 'M36 steel screw', 'All the hot gas leaves through this hollow screw. A smaller hole gives a higher pressure in the chamber.', 'screw']];
