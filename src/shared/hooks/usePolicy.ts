import { useContext } from "react";

import {
  PolicyContext,
} from "../context/PolicyContext";

export default function usePolicy() {
  return useContext(PolicyContext);
}
