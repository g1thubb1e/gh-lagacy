import { create } from 'zustand';
import * as THREE from 'three';

interface OutlineState {
  selectedMeshes: THREE.Mesh[];
  setSelectedMeshes: (meshes: THREE.Mesh[]) => void;
  clearSelection: () => void;
}

export const useOutlineStore = create<OutlineState>((set) => ({
  selectedMeshes: [],
  setSelectedMeshes: (meshes) => set({ selectedMeshes: meshes }),
  clearSelection: () => set({ selectedMeshes: [] }),
}));
