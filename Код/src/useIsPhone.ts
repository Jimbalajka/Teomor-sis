import { useEffect, useState } from 'react';

const PHONE_MQ = '(max-width: 720px)';

/** Portrait/phone layout breakpoint — keep in sync with CSS `@media (max-width: 720px)`. */
export function useIsPhone(): boolean {
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(PHONE_MQ);
    const update = () => setIsPhone(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isPhone;
}
