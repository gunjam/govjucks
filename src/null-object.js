const NullObject = function () {};
NullObject.prototype = Object.create(null);
NullObject.isNullObject = function (obj) {
  return obj instanceof NullObject;
};
export default NullObject;
