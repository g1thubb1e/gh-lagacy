import ShipDeck from './ShipDeck';
import NeonEdges from './NeonEdges';
import ShipHull from './ShipHull';
import Thrusters from './Thrusters';
import ThrusterEmitters from './ThrusterEmitters';
import GrassPatch from './GrassPatch';

type NeonStyle = 'alternate' | 'corner-accent' | 'cyan-only';

interface AirboardProps {
  showHull?: boolean;
  showPanelLines?: boolean;
  showAuxThrusters?: boolean;
  showHoverGlow?: boolean;
  showGrassPatch?: boolean;
  glowOn?: boolean;
  emittersOn?: boolean;
  neonStyle?: NeonStyle;
}

export default function Airboard({
  showHull = true,
  showPanelLines = true,

  showGrassPatch = true,
  glowOn = true,
  emittersOn = false,
  neonStyle = 'alternate',
}: AirboardProps) {
  return (
    <group>
      <ShipDeck />
      <NeonEdges style={neonStyle} />
      {showHull && <ShipHull showPanelLines={showPanelLines} />}
      <Thrusters glowOn={glowOn} />
      <ThrusterEmitters enabled={emittersOn} />
      {showGrassPatch && <GrassPatch />}
    </group>
  );
}
