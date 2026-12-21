import { useAuth } from '../context/AuthContext';
import type { OrganizationType } from '../../shared/roles';

export function useTrack() {
  const { currentUser } = useAuth();
  const organizationType: OrganizationType = currentUser?.organizationType || 'college';

  return {
    track: 'education' as const,
    isEducation: true,
    organizationType,
    labels: {
      cohort: 'Class',
      cohorts: 'Classes',
      member: 'Learner',
      members: 'Learners',
      org: organizationType === 'school' ? 'School' : 'Campus',
      instructor: 'Teacher',
    },
  };
}
