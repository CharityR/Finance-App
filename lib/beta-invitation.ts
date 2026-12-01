import {createHash,timingSafeEqual} from "node:crypto";
export const INVITE_COOKIE="kovault-beta-link";
const expected=Buffer.from("5f93ab0485b25462e2d1b4d2aab54dfd4ad6768e92f5e4146812991e2ae2c772","hex");
export function validInvitation(value:string|undefined|null):value is string{
 if(!value||value.length!==72)return false;
 return timingSafeEqual(createHash("sha256").update(value).digest(),expected);
}
