export const supplierNames = ['桂林公证处', '华强公证处', '南方公证处', '石城公证处', '张江公证处'];

// Remove the former preloaded directory once; subsequent manually added records persist.
export function supplementSupplierDirectory(state) {
  if (state.supplierDirectoryCleared) return false;
  state.suppliers = [];
  state.supplierDirectoryCleared = true;
  return true;
}
