import { useAuth } from '../context/AuthContext';
import { EDUCATION_ROLES } from '../../shared/roles';
import type { OrganizationType } from '../../shared/roles';

export function useTrack() {
  const { currentUser } = useAuth();
  const isEducation = Boolean(
    currentUser?.role && (EDUCATION_ROLES as readonly string[]).includes(currentUser.role)
  );
  const organizationType: OrganizationType =
    currentUser?.organizationType ||
    (currentUser?.role === 'district_admin'
      ? 'district'
      : isEducation
      ? 'school'
      : 'business');

  return {
    track: (isEducation ? 'education' : 'corporate') as 'education' | 'corporate',
    isEducation,
    isCorporate: !isEducation,
    organizationType,
    labels: isEducation
      ? {
          cohort: 'Class',
          cohorts: 'Classes',
          member: 'Student',
          members: 'Students',
          org: organizationType === 'district' ? 'District' : 'School',
          instructor: 'Teacher',
        }
      : {
          cohort: 'Department Group',
          cohorts: 'Department Groups',
          member: 'Learner',
          members: 'Learners',
          org: 'Company',
          instructor: 'Trainer',
        },
  };
}
