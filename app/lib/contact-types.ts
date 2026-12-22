export type ContactInfo = {
  email: string;
  wechat: string;
  phone: string;
  linkLabel: string;
  linkUrl: string;
  updatedAt: string;
};

export const emptyContact: ContactInfo = {
  email: "", wechat: "", phone: "", linkLabel: "", linkUrl: "", updatedAt: "",
};
