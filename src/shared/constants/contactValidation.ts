export const emailPattern = String.raw`[A-Za-z0-9_!#$%&'*+=?~\x2d\x2f\x5e\x60\x7b\x7c\x7d]+(?:\.[A-Za-z0-9_!#$%&'*+=?~\x2d\x2f\x5e\x60\x7b\x7c\x7d]+)*@[A-Za-z0-9](?:(?:[A-Za-z0-9]|-){0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:(?:[A-Za-z0-9]|-){0,61}[A-Za-z0-9])?)+`;
export const phonePattern = String.raw`(?:[0-9](?:(?: |-)?[0-9]){9}|\+[1-9](?:(?: |-)?[0-9]){6,14})`;
export const emailHint = "Enter a full email address, such as name@example.com.";
export const phoneHint = "Enter a 10-digit phone number, or include + and the country code.";
