export const AVATARS = [
  { id: "fox", src: "/avatars/fox.jpg", label: "Zorro" },
  { id: "panda", src: "/avatars/panda.jpg", label: "Panda" },
  { id: "frog", src: "/avatars/frog.jpg", label: "Rana" },
  { id: "lion", src: "/avatars/lion.jpg", label: "León" },
  { id: "unicorn", src: "/avatars/unicorn.jpg", label: "Unicornio" },
  { id: "octopus", src: "/avatars/octopus.jpg", label: "Pulpo" },
  { id: "owl", src: "/avatars/owl.jpg", label: "Búho" },
  { id: "cat", src: "/avatars/cat.jpg", label: "Gato" },
  { id: "dog", src: "/avatars/dog.jpg", label: "Perro" },
  { id: "monkey", src: "/avatars/monkey.jpg", label: "Mono" },
  { id: "penguin", src: "/avatars/penguin.jpg", label: "Pingüino" },
  { id: "dragon", src: "/avatars/dragon.jpg", label: "Dragón" },
  { id: "rabbit", src: "/avatars/rabbit.jpg", label: "Coneja" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

export function getAvatar(avatarId: string) {
  return AVATARS.find((avatar) => avatar.id === avatarId) ?? AVATARS[0];
}

export function isAvatarId(value: string): value is AvatarId {
  return AVATARS.some((avatar) => avatar.id === value);
}
