export const getErrorMessage = (error) => {
  if (error?.response?.status === 401 || error?.response?.status === 403) {
    return "Your session may have expired or is not authorized for AI chat. Please sign in again, then retry.";
  }

  if (error?.code === "ECONNABORTED") {
    return "The response took longer than expected. Please try again.";
  }

  return (
    error?.response?.data?.error?.message ||
    error?.response?.data?.message ||
    error?.message ||
    "Something went wrong. Please try again."
  );
};

export const formatTimestamp = (value) => {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const time = { hour: "numeric", minute: "2-digit" };

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString(undefined, time);
  }

  return date.toLocaleString(undefined, {
    ...time,
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
};
