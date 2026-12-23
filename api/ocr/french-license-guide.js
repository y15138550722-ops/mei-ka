// Field numbering and terminology from the supplied 法国.docx translation template.
export const FRENCH_LICENSE_TRANSLATION_GUIDE = `
This is a French driving licence. Use the French template terminology below, never US licence terminology.
Read actual image values only. Template placeholders are not values. Return empty strings for unreadable values.
1 = surname, 2 = givenName, 3 = birthDate and birthplace, 4a = issueDate, 4b = expiryDate,
4c = issuing authority (preserve its code; translate prefecture as 省警察局), 5 = licenseNumber,
7 = signature (image only; do not infer a name), 9 = classType.
Read every category code printed in field 9 on the FRONT into fields.classType, including multiple codes in printed order.
Also add a front classType row with the exact printed text of field 9. Do not confuse the field number with a category.
For frontPortraitBox and frontSignatureBox, locate the holder's main printed portrait and the handwritten signature in field 7 on the FRONT image, respectively.
Return each box as the string "left,top,right,bottom" in integer coordinates on a 0–1000 scale relative to the entire uploaded front image, including any borders or margins.
Return the tight bounding rectangle for the actual image or handwriting; exclude surrounding labels, other text and any secondary portrait. Return an empty string when absent or uncertain.
Use ISO YYYY-MM-DD dates in fields. Keep names and licence numbers exactly as printed.
Use the issuingRegion row for the complete 4c authority and code; fields.state must contain that authority.
Use the birthDate row for the complete date AND birthplace; translate the birthplace faithfully.
For every back-side category, create a separate classDescription row whose label is exactly its category code,
such as B or AM. originalText must preserve that row's visible columns 9, 10, 11, 12.
translatedText must have exactly three pipe-separated values: valid-from | valid-until | additional notes.
Leave empty columns empty; do not infer entitlements or expiry dates from other categories.
Use an other row labelled 机器可读区 for a visible machine-readable zone, copied exactly; leave it empty if absent.
Do not invent a Chinese-equivalent driving category. The translator equivalence note requires human verification.
`;

export const withFrenchLicenseImageFields = (schema) => ({
  ...schema,
  properties: {
    ...schema.properties,
    fields: {
      ...schema.properties.fields,
      properties: {
        ...schema.properties.fields.properties,
        frontPortraitBox: { type: 'string' },
        frontSignatureBox: { type: 'string' },
      },
      required: [...schema.properties.fields.required, 'frontPortraitBox', 'frontSignatureBox'],
    },
  },
});
