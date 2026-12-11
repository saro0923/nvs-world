// The pets the shop serves, shown as "Shop by pet" buttons and in the admin editor.
// The values must match PET_TYPES in worker/index.js and the CHECK in worker/schema.sql.
export const PETS = [
  { value: 'dog', label: 'Dogs', single: 'Dog' },
  { value: 'cat', label: 'Cats', single: 'Cat' },
  { value: 'bird', label: 'Birds', single: 'Bird' },
  { value: 'fish', label: 'Fish', single: 'Fish' },
  { value: 'small-pet', label: 'Small pets', single: 'Small pet' },
]

export const petLabel = (value) => PETS.find((p) => p.value === value)?.label ?? ''
export const petSingle = (value) => PETS.find((p) => p.value === value)?.single ?? 'All pets'

// Suggestions shown in the admin "Age group" box. Any text is allowed.
export const AGE_GROUPS = ['Puppy', 'Kitten', 'Junior', 'Adult', 'Senior', 'All ages']
