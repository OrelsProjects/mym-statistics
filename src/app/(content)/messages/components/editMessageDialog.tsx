import { FoldersDropdown } from "@/app/(content)/messages/components/foldersDropdown";
import { IconPicker } from "@/app/(content)/messages/components/iconPicker";
import { isWebsiteIconCode } from "@/lib/messageIconCode";
import {
  resolveMessageDisplayIcon,
  resolvedMessageIconCode,
} from "@/lib/customMessageIcons";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { TopicIconDisc } from "@/components/ui/topicIcon";
import { FolderNoCreatedAt } from "@/models/folder";
import type { MessageNoCreatedAt } from "@/models/message";
import { useFormik } from "formik";
import { useMemo, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { cn } from "@/lib/utils";
import {
  aquaButtonClass,
  ImageThumb,
  PdfChip,
} from "@/app/(content)/messages/components/attachmentUi";
import {
  deleteMessageAttachment,
  uploadMessageAttachment,
} from "@/app/(content)/messages/components/attachmentClient";
import type { MessageAttachmentPublic } from "@/lib/messageAttachments/types";
import { MAX_MESSAGE_IMAGES } from "@/lib/messageAttachments/types";

export const EditMessageComponent = ({
  open,
  message,
  folder,
  onEdit,
  onDelete,
  onCreate,
  onClose,
  onAttachmentsChanged,
}: {
  open: boolean;
  message: MessageNoCreatedAt | null;
  folder: FolderNoCreatedAt | null;
  onDelete: (messageId: string) => void;
  onCreate: ({
    title,
    shortTitle,
    body,
    folderId,
    position,
  }: {
    title: string;
    shortTitle: string;
    iconCode: string;
    body: string;
    folderId: string;
    position: number;
  }) => void | Promise<{ id: string } | void>;
  onEdit: ({
    title,
    shortTitle,
    body,
    position,
    folderId,
    id,
    oldFolderId,
  }: {
    title: string;
    shortTitle: string;
    iconCode: string;
    body: string;
    position: number;
    folderId: string;
    id: string;
    oldFolderId?: string;
  }) => void;
  onClose: () => void;
  onAttachmentsChanged?: (messageId: string, attachments: MessageAttachmentPublic[]) => void;
}) => {
  const isEdit = useMemo(() => !!message?.title, [message]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [attachments, setAttachments] = useState<MessageAttachmentPublic[]>(message?.attachments ?? []);
  const [pendingPdf, setPendingPdf] = useState<File | null>(null);
  const [pendingImages, setPendingImages] = useState<File[]>([]);
  const [attachBusy, setAttachBusy] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const formik = useFormik({
    initialValues: {
      title: message?.title || "",
      // The website icon lives in iconCode; shortTitle stays the app's emoji/text.
      shortTitle: message?.shortTitle || "",
      iconCode: (message && resolvedMessageIconCode(message)) || "",
      body: message?.body || "",
      folderId: folder?.id || "",
      position: message?.position || 0,
      oldFolderId: folder?.id,
    },
    onSubmit: values => {
      if (!values.folderId) {
        toast.error("נא לבחור תיקיה");
        return;
      }
      if (!values.iconCode.trim()) {
        toast.error("נא לבחור אייקון");
        return;
      }
      const { oldFolderId, ...messageNoOldFolderId } = values;
      // Never send an icon: or img: code as shortTitle.
      if (isWebsiteIconCode(messageNoOldFolderId.shortTitle)) {
        messageNoOldFolderId.shortTitle = "";
      }
      void (async () => {
        try {
          if (isEdit && message) {
            await onEdit({
              ...messageNoOldFolderId,
              id: message.id,
              oldFolderId: values.oldFolderId,
            });
            onAttachmentsChanged?.(message.id, attachments);
            onClose();
          } else {
            const created = await onCreate(messageNoOldFolderId);
            const createdId = created && "id" in created ? created.id : "";
            const uploaded: MessageAttachmentPublic[] = [];
            if (createdId) {
              if (pendingPdf) uploaded.push(await uploadMessageAttachment(createdId, pendingPdf, "pdf"));
              for (const image of pendingImages) {
                uploaded.push(await uploadMessageAttachment(createdId, image, "image"));
              }
              onAttachmentsChanged?.(createdId, uploaded);
            }
            onClose();
          }
        } catch (error: any) {
          toast.error(error?.message || "שגיאה בשמירת ההודעה");
        }
      })();
    },
  });

  // Preview the form's chosen icon id. Title defaults are applied when the
  // dialog opens, via resolvedMessageIconCode, so a later lucide pick stays visible.
  const selectedIcon = resolveMessageDisplayIcon({
    iconCode: formik.values.iconCode,
  });

  useEffect(() => {
    formik.setValues({
      title: message?.title || "",
      shortTitle: message?.shortTitle || "",
      iconCode: (message && resolvedMessageIconCode(message)) || "",
      body: message?.body || "",
      position: message?.position || 0,
      folderId: folder?.id || "",
      oldFolderId: folder?.id || "",
    });
    setPickerOpen(false);
    setAttachments(message?.attachments ?? []);
    setPendingPdf(null);
    setPendingImages([]);
  }, [message, folder]);

  useEffect(() => {
    if (!open) setPickerOpen(false);
  }, [open]);

  const shortTitlePreview = formik.values.iconCode
    ? selectedIcon.kind === "image"
      ? selectedIcon.icon.pickLabel
      : selectedIcon.pickLabel
    : "בחרו אייקון";

  return (
    <Dialog
      open={open}
      onOpenChange={value => {
        if (!value) onClose();
      }}
    >
      <DialogContent
        closeOnOutsideClick={false}
        className={cn(
          // Do not add `relative` here: twMerge would override the base
          // `fixed` class and drop the dialog into document flow at the
          // bottom of the page. `fixed` is already a containing block for
          // the absolutely positioned icon picker.
          "left-0 top-0 flex h-[100dvh] max-h-[100dvh] w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none",
          "sm:left-[50%] sm:top-[50%] sm:h-auto sm:max-h-[90dvh] sm:max-w-lg sm:translate-x-[-50%] sm:translate-y-[-50%] sm:rounded-lg sm:gap-4",
          pickerOpen && "sm:h-[90dvh]",
          "4k:w-[80%] 4k:max-w-full 4k:aspect-video",
        )}
      >
        <form
          onSubmit={formik.handleSubmit}
          className="min-h-0 flex-1 overflow-y-auto flex flex-col gap-4 justify-start"
          dir="rtl"
        >
          <DialogTitle dir="rtl" className="mt-8 4k:text-6xl">
            עריכת הודעה
          </DialogTitle>
          <FoldersDropdown
            onFolderSelected={folderId =>
              formik.setFieldValue("folderId", folderId)
            }
            selectedFolderId={formik.values.folderId}
          />

          <Input
            label="כותרת"
            name="title"
            value={formik.values.title}
            onChange={formik.handleChange}
            required
            className="4k:text-2xl"
          />
          <div className="flex flex-col gap-0 w-full">
            <label className="text-sm 4k:text-4xl text-foreground">אייקון</label>
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="mt-1 flex h-11 w-full items-center gap-3 rounded-md border border-input bg-transparent px-3 text-right shadow-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/60 dark:bg-dark-bg"
              aria-haspopup="dialog"
              aria-expanded={pickerOpen}
            >
              {formik.values.iconCode ? (
                selectedIcon.kind === "image" ? (
                  <TopicIconDisc
                    imageSrc={selectedIcon.icon.src}
                    hue={selectedIcon.icon.hue}
                    size={32}
                    iconSize={26}
                    label={selectedIcon.icon.pickLabel}
                  />
                ) : (
                  <TopicIconDisc
                    iconName={selectedIcon.iconName}
                    hue={selectedIcon.hue}
                    size={32}
                    iconSize={16}
                    label={selectedIcon.pickLabel}
                  />
                )
              ) : (
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-input text-xs text-muted-foreground">
                  +
                </span>
              )}
              <span
                className={
                  formik.values.iconCode
                    ? "text-sm"
                    : "text-sm italic text-muted-foreground"
                }
              >
                {shortTitlePreview}
              </span>
            </button>
          </div>
          <Textarea
            label="תוכן"
            name="body"
            value={formik.values.body}
            onChange={formik.handleChange}
            rows={10}
            required
          />
          <div className="flex flex-col gap-2 rounded-2xl border border-[#e6f3f2] bg-[#f7fcfc] p-3">
            <div className="text-sm font-semibold text-[#0b4f5e]">קבצים מצורפים</div>
            {(attachments.filter(a => a.kind === "pdf").length || pendingPdf) ? (
              <PdfChip
                attachment={
                  pendingPdf
                    ? { name: pendingPdf.name, size: pendingPdf.size, url: "#" }
                    : attachments.find(a => a.kind === "pdf")!
                }
                onRemove={() => {
                  if (pendingPdf) {
                    setPendingPdf(null);
                    return;
                  }
                  const pdf = attachments.find(a => a.kind === "pdf");
                  if (!pdf || !message?.id) return;
                  void (async () => {
                    try {
                      setAttachBusy(true);
                      await deleteMessageAttachment(message.id, pdf.id);
                      setAttachments(prev => {
                        const next = prev.filter(a => a.id !== pdf.id);
                        onAttachmentsChanged?.(message.id, next);
                        return next;
                      });
                    } catch (error: any) {
                      toast.error(error?.message || "לא ניתן להסיר את הקובץ");
                    } finally {
                      setAttachBusy(false);
                    }
                  })();
                }}
              />
            ) : null}
            {(attachments.some(a => a.kind === "image") || pendingImages.length) ? (
              <div className="grid grid-cols-3 gap-2">
                {attachments
                  .filter(a => a.kind === "image")
                  .map(image => (
                    <ImageThumb
                      key={image.id}
                      attachment={image}
                      onRemove={() => {
                        if (!message?.id) return;
                        void (async () => {
                          try {
                            setAttachBusy(true);
                            await deleteMessageAttachment(message.id, image.id);
                            setAttachments(prev => {
                              const next = prev.filter(a => a.id !== image.id);
                              onAttachmentsChanged?.(message.id, next);
                              return next;
                            });
                          } catch (error: any) {
                            toast.error(error?.message || "לא ניתן להסיר את התמונה");
                          } finally {
                            setAttachBusy(false);
                          }
                        })();
                      }}
                    />
                  ))}
                {pendingImages.map((file, index) => (
                  <ImageThumb
                    key={`${file.name}-${index}`}
                    attachment={{ name: file.name, url: URL.createObjectURL(file) }}
                    onRemove={() =>
                      setPendingImages(prev => prev.filter((_, i) => i !== index))
                    }
                  />
                ))}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={aquaButtonClass}
                disabled={attachBusy}
                onClick={() => pdfInputRef.current?.click()}
              >
                📎 צירוף PDF
              </button>
              <button
                type="button"
                className={aquaButtonClass}
                disabled={attachBusy}
                onClick={() => imageInputRef.current?.click()}
              >
                🖼️ הוספת תמונות
              </button>
            </div>
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                if (file.size > 10 * 1024 * 1024) {
                  toast.error("קובץ PDF יכול להיות עד 10MB");
                  return;
                }
                if (!isEdit || !message?.id) {
                  setPendingPdf(file);
                  return;
                }
                void (async () => {
                  try {
                    setAttachBusy(true);
                    const uploaded = await uploadMessageAttachment(message.id, file, "pdf");
                    setAttachments(prev => {
                      const next = [...prev.filter(a => a.kind !== "pdf"), uploaded];
                      onAttachmentsChanged?.(message.id, next);
                      return next;
                    });
                  } catch (error: any) {
                    toast.error(error?.message || "צירוף PDF נכשל");
                  } finally {
                    setAttachBusy(false);
                  }
                })();
              }}
            />
            <input
              ref={imageInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
              multiple
              className="hidden"
              onChange={event => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                if (!files.length) return;
                const currentCount =
                  attachments.filter(a => a.kind === "image").length + pendingImages.length;
                const room = MAX_MESSAGE_IMAGES - currentCount;
                if (room <= 0) {
                  toast.error(`אפשר לצרף עד ${MAX_MESSAGE_IMAGES} תמונות להודעה`);
                  return;
                }
                const chosen = files.slice(0, room);
                if (!isEdit || !message?.id) {
                  setPendingImages(prev => [...prev, ...chosen]);
                  return;
                }
                void (async () => {
                  try {
                    setAttachBusy(true);
                    const uploaded: MessageAttachmentPublic[] = [];
                    for (const file of chosen) {
                      uploaded.push(await uploadMessageAttachment(message.id, file, "image"));
                    }
                    setAttachments(prev => {
                      const next = [...prev, ...uploaded];
                      onAttachmentsChanged?.(message.id, next);
                      return next;
                    });
                  } catch (error: any) {
                    toast.error(error?.message || "הוספת תמונות נכשלה");
                  } finally {
                    setAttachBusy(false);
                  }
                })();
              }}
            />
          </div>
          <Button type="submit" disabled={attachBusy}>שמור</Button>
          {isEdit && (
            <Button
              variant="link"
              className="text-destructive"
              onClick={() => {
                if (message) onDelete(message.id);
              }}
            >
              מחק
            </Button>
          )}
        </form>
        {pickerOpen ? (
          <IconPicker
            onSelect={iconId => {
              formik.setFieldValue("iconCode", iconId);
              setPickerOpen(false);
            }}
            onClose={() => setPickerOpen(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
