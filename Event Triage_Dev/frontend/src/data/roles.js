// If this file already exists, make sure 'ops' is included.
export const ROLE_OPTIONS = [
  { value: 'owner',    label: 'Business Owner / Director' },
  { value: 'ops',      label: 'Operations Manager' },   // ← ensure this is present
  { value: 'contracts',label: 'Contracts Manager' },   // ← added contracts role
  { value: 'service',  label: 'Service Manager' },
  { value: 'finance',  label: 'Finance Manager' },
  { value: 'other',    label: 'Other' },
];

export const ROLES = {
  owner: 'owner',
  ops: 'ops',
  contracts: 'contracts',
  finance: 'finance',
  other: 'other'
};