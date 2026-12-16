export const validateTravel = ({ start, end, pauses }) => {
  let previous = start

  if (Number.isSafeInteger(start) && Number.isSafeInteger(end) && end > start && Array.isArray(pauses)) {
    for (const { stop, wake, resume } of pauses) {
      if (Number.isSafeInteger(stop) && Number.isSafeInteger(wake) && Number.isSafeInteger(resume) &&
          stop >= previous && wake > stop && resume >= wake && resume < end) {
        previous = resume
      } else {
        throw new Error('Invalid overnight stop')
      }
    }
  } else {
    throw new Error('Invalid travel schedule')
  }
}
