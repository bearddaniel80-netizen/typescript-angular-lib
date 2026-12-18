import { MenuModelItem } from '../types';

export const TEST_MENU: MenuModelItem[] = [
  {
    id: "manifest",
    label: "Manifest",
    endpoint: "/api/manifest/list",
  },
  {
    id: "suite",
    label: "Suite",
    endpoint: "/api/suite/list",
  },
  {
    id: "tag",
    label: "Tag",
    endpoint: "/api/tag/list",
  },
];

export const DOC_MENU: MenuModelItem[] = [
  {
    id: "examples",
    label: "Examples",
    endpoint: "/api/examples/list",
  },
  {
    id: "scripts",
    label: "Scripts",
    endpoint: "/api/scripts/list",
  },
  {
    id: "sources",
    label: "Sources",
    endpoint: "/api/sources/list",
  },
];

