import React, { useMemo } from 'react';
import { createAvatar } from '@dicebear/core';
import * as notionists from '@dicebear/notionists';

export const colors = { Lilac: 'd8c7f8', Apricot: 'ffcaac', Mint: 'b7dfcc', Sky: 'b8d7f4', Butter: 'f3df9a' };

export function avatarColor(student) {
  return student.avatar_color || Object.values(colors)[Number(student.id) % Object.keys(colors).length] || colors.Lilac;
}

export default function StudentAvatar({ student, size }) {
  const seed = [student.id, student.avatar_variant || 0].join('-');
  const color = avatarColor(student);
  const src = useMemo(() => createAvatar(notionists, { seed, backgroundColor: [color] }).toDataUri(), [seed, color]);
  return <img className="student-portrait" src={src} width={size} height={size} alt="" />;
}
