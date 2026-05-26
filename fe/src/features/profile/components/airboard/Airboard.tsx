import ShipDeck from './ShipDeck';
import NeonEdges from './NeonEdges';
import ShipHull from './ShipHull';
import Thrusters from './Thrusters';
import ThrusterEmitters from './ThrusterEmitters';
import GrassPatch from '../contribution/GrassPatch';
import DeckPattern from './DeckPattern';

type NeonStyle = 'alternate' | 'corner-accent' | 'cyan-only';

interface AirboardProps {
  showHull?: boolean;
  showPanelLines?: boolean;
  showAuxThrusters?: boolean;
  showHoverGlow?: boolean;
  showGrassPatch?: boolean;
  showDeckPattern?: boolean;
  glowOn?: boolean;
  emittersOn?: boolean;
  neonStyle?: NeonStyle;
}

export default function Airboard({
  showHull = true,
  showPanelLines = true,
  showGrassPatch = true,
  showDeckPattern = true,
  glowOn = true,
  emittersOn = false,
  neonStyle = 'alternate',
}: AirboardProps) {
  return (
    <group>
      <ShipDeck />
      {showDeckPattern && <DeckPattern />}
      <NeonEdges style={neonStyle} />
      {showHull && <ShipHull showPanelLines={showPanelLines} />}
      <Thrusters glowOn={glowOn} />
      <ThrusterEmitters enabled={emittersOn} />
      {showGrassPatch && <GrassPatch />}
    </group>
  );
}
