import { createBrowserRouter } from 'react-router';
import { Layout } from './screens';
import {
  Checklist, Dashboard, Essentials, Family, FamilyProfile, Landing, MissingPerson,
  MythBuster, OnboardingPage, Resources, Scenarios, Settings,
} from './phase-one';
import { MissingPet, PetProfile } from './pet-safety';
import { Academy, PocketGuide } from './academy-pocket';
import { InstallReadyNow, LocalReadyBot, OfflineKit, SyncSettings } from './phase-two';

export const router = createBrowserRouter([{
  path: '/',
  Component: Layout,
  children: [
    { index: true, Component: Landing },
    { path: 'onboarding', Component: OnboardingPage },
    { path: 'dashboard', Component: Dashboard },
    { path: 'checklist', Component: Checklist },
    { path: 'essentials', Component: Essentials },
    { path: 'learn', Component: Academy },
    { path: 'pocket-guide', Component: PocketGuide },
    { path: 'offline-kit', Component: OfflineKit },
    { path: 'install', Component: InstallReadyNow },
    { path: 'sync-settings', Component: SyncSettings },
    { path: 'family', Component: Family },
    { path: 'family/pet/:petId', Component: PetProfile },
    { path: 'family/:memberId', Component: FamilyProfile },
    { path: 'missing', Component: MissingPerson },
    { path: 'missing-pet', Component: MissingPet },
    { path: 'mythbuster', Component: MythBuster },
    { path: 'scenarios', Component: Scenarios },
    { path: 'resources', Component: Resources },
    { path: 'settings', Component: Settings },
    { path: 'readybot', Component: LocalReadyBot },
    { path: '*', Component: Landing },
  ],
}]);
