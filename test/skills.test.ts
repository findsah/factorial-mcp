import { describe, expect, it } from 'vitest';
import { parseRoleToolAccess } from '../src/role-access.js';
import { parseRoleSkillAccess, parseSkillCatalog } from '../src/skills.js';

describe('MCP skill access', () => {
  const roles = parseRoleToolAccess(
    JSON.stringify({
      viewer: ['factorial_api_catalog'],
      operator: ['factorial_api_catalog', 'factorial_write_resource'],
    })
  );
  const skills = parseSkillCatalog(
    JSON.stringify([
      {
        id: 'employee_guide',
        title: 'Employee guide',
        description: 'Guide employees through common tasks.',
        instructions: 'Give concise steps for common employee tasks.',
      },
    ])
  );

  it('defaults to no skills and restricts configured skills to assigned roles', () => {
    expect(parseRoleSkillAccess(undefined, roles, skills).size).toBe(0);
    const access = parseRoleSkillAccess(
      '{"viewer":["employee_guide"]}',
      roles,
      skills
    );
    expect([...access.get('viewer')!]).toEqual(['employee_guide']);
    expect(access.has('operator')).toBe(false);
  });

  it('rejects unknown roles and skills', () => {
    expect(() =>
      parseRoleSkillAccess('{"owner":["employee_guide"]}', roles, skills)
    ).toThrow('unknown role "owner"');
    expect(() =>
      parseRoleSkillAccess('{"viewer":["missing_skill"]}', roles, skills)
    ).toThrow('unknown skill "missing_skill"');
  });

  it('rejects duplicate skill identifiers', () => {
    const duplicateSkills = JSON.stringify([
      {
        id: 'duplicate',
        title: 'First',
        description: 'First skill.',
        instructions: 'First instructions.',
      },
      {
        id: 'duplicate',
        title: 'Second',
        description: 'Second skill.',
        instructions: 'Second instructions.',
      },
    ]);
    expect(() => parseSkillCatalog(duplicateSkills)).toThrow('duplicate skill id');
  });
});
