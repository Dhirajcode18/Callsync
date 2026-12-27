import {useMemo} from "react";
import {
  useLocation,
  useNavigate,
  useRevalidator,
  useSearchParams as useRouterSearchParams,
} from "react-router-dom";

export {useParams} from "react-router-dom";

export function usePathname() {
  return useLocation().pathname;
}

export function useSearchParams() {
  return useRouterSearchParams()[0];
}

export function useRouter() {
  const navigate = useNavigate();
  const {revalidate} = useRevalidator();
  return useMemo(() => ({
    push: (path: string) => void navigate(path),
    refresh: () => void revalidate(),
  }), [navigate, revalidate]);
}
