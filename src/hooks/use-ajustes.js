'use client';

import { useSyncExternalStore } from 'react';
import { ajustes, aoMudarAjustes, PADRAO } from '@/game/ajustes';

// No servidor vale o padrão; no navegador, o que está guardado.
export const useAjustes = () => useSyncExternalStore(aoMudarAjustes, ajustes, () => PADRAO);
