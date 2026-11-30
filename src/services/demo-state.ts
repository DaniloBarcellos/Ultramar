// Notas e favoritos das obras de demonstração, salvos só neste navegador.
interface DemoState {
  stars: Record<string, number>;
  favorites: string[];
}

const keyFor = (userId: string): string => `ultramar_demo_${userId}`;

export function readDemoState(userId: string): DemoState {
  try {
    const saved = localStorage.getItem(keyFor(userId));
    if (saved) return JSON.parse(saved) as DemoState;
  } catch (error) {
    console.error(error);
  }
  return { stars: {}, favorites: [] };
}

export function writeDemoState(userId: string, state: DemoState): void {
  localStorage.setItem(keyFor(userId), JSON.stringify(state));
}
