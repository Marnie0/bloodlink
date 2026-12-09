import { Droplet, Heart } from 'lucide-react';

// Choices for the signup form.

export const ROLES = [
  { value: 'donor', label: 'متبرع', hint: 'تصلني طلبات تناسب فصيلتي', Icon: Heart },
  { value: 'requester', label: 'صاحب طلب', hint: 'أطلب دمًا لمريض', Icon: Droplet },
];

// A short list until the backend provides governorates and areas
export const GOVERNORATES = [
  { name: 'القاهرة', areas: ['مدينة نصر', 'مصر الجديدة', 'المعادي', 'شبرا', 'العباسية', 'وسط البلد'] },
  { name: 'الجيزة', areas: ['الدقي', 'المهندسين', 'الهرم', 'فيصل', '6 أكتوبر', 'الشيخ زايد'] },
  { name: 'الإسكندرية', areas: ['سموحة', 'سيدي جابر', 'المنتزه', 'العجمي', 'محرم بك'] },
  { name: 'القليوبية', areas: ['بنها', 'شبرا الخيمة', 'قليوب', 'العبور'] },
];

export const PASSWORD_MIN = 8;

// Same limits as the server (middleware/avatar_upload.middleware.js)
export const AVATAR_MAX_MB = 2;
export const AVATAR_TYPES = ['image/jpeg', 'image/png'];
